import { useSyncExternalStore } from 'react';
import identity from '../data/planetary-identity.json';
import { extendsEdition, maxEditionBytes, verifyEdition, type SignedEdition, type VerifiedEdition } from './edition';
import { defaultProviders } from './community/providers';
import { accessEditionCache } from './edition-cache';

const savedKey = 'infinipedia:planetary-desk:' + identity.publicKey;
const changedKey = savedKey + ':changed';
const limitKey = savedKey + ':retry';
// Any host may carry the edition. The signature decides whether the reader accepts it. The repository copy answers
// fastest, and the gateways take over when it is down.
const mirrors = import.meta.env.VITE_PLANETARY_EDITION_URL
  ? [import.meta.env.VITE_PLANETARY_EDITION_URL]
  : [
      'https://raw.githubusercontent.com/bitsocialnet/infinipedia/master/public/editions/planetary-desk.json',
      ...defaultProviders.gateways.map((gateway) => `${gateway}/ipns/${identity.ipns}`),
    ];
const seedUrl = new URL('./editions/planetary-desk.json', document.baseURI).href;

type Status = 'loading' | 'included' | 'saved' | 'checking' | 'current' | 'unavailable';
let snapshot: { edition: VerifiedEdition | null; status: Status; retryAt: number } = { edition: null, status: 'loading', retryAt: 0 };
const listeners = new Set<() => void>();
let initial: Promise<void> | undefined;
let updating: Promise<void> | undefined;
let lastCheck = 0;
let cooldownTimer: number | undefined;

function set(status: Status, edition = snapshot.edition, retryAt = snapshot.retryAt) {
  snapshot = { status, edition, retryAt };
  for (const listener of listeners) listener();
}

function cooldown(until: number) {
  const delay = until - Date.now();
  if (!Number.isFinite(delay) || delay <= 0 || delay > 86_400_000) return false;
  window.clearTimeout(cooldownTimer);
  set('unavailable', snapshot.edition, until);
  cooldownTimer = window.setTimeout(() => set(snapshot.status, snapshot.edition, 0), delay);
  return true;
}

function rateLimited() {
  if (snapshot.retryAt > Date.now()) return true;
  try {
    return cooldown(Number(localStorage.getItem(limitKey)));
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useEdition() {
  return useSyncExternalStore(subscribe, () => snapshot);
}

class RateLimit extends Error {
  readonly until: number;
  constructor(until: number) {
    super('Rate limited.');
    this.until = until;
  }
}

async function fetchLatest() {
  const [first, ...rest] = mirrors;
  try {
    return await fetchEdition(first).catch((error: unknown) => {
      if (!rest.length) throw error;
      return Promise.any(rest.map(fetchEdition)).catch((others: AggregateError) => {
        throw [error, ...others.errors].find((each) => each instanceof RateLimit) ?? error;
      });
    });
  } catch (error) {
    if (error instanceof RateLimit) {
      cooldown(error.until);
      try {
        localStorage.setItem(limitKey, String(error.until));
      } catch {
        // The current tab still observes the cooldown without storage.
      }
    }
    throw error;
  }
}

// Bound the decoded response even when a gateway streams it without a Content-Length.
async function fetchEdition(url: string) {
  const response = await fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) });
  if (response.status === 429) {
    // A cross-origin gateway may not expose Retry-After to the browser.
    const header = response.headers.get('Retry-After') ?? '';
    const retry = /^\d+$/.test(header) ? Date.now() + Number(header) * 1000 : Date.parse(header);
    throw new RateLimit(Date.now() + Math.min(86_400_000, Math.max(60_000, (retry || 0) - Date.now())));
  }
  if (!response.ok || !response.body) throw new Error('Edition unavailable.');
  const reader = response.body.getReader();
  const bytes: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxEditionBytes) {
      await reader.cancel();
      throw new Error('Edition too large.');
    }
    bytes.push(value);
  }
  const doc: SignedEdition = JSON.parse(await new Blob(bytes).text());
  return verifyEdition(doc, identity.publicKey);
}

function requireExtension(next: VerifiedEdition, previous?: VerifiedEdition | null) {
  if (previous && !extendsEdition(next, previous)) throw new Error('Index does not extend the last verified issue.');
}

function accept(next: VerifiedEdition, status: Status) {
  const previous = snapshot.edition;
  requireExtension(next, previous);
  set(status, previous?.document.signature === next.document.signature ? previous : next);
}

async function restoreSaved(text: string | null | undefined) {
  try {
    if (text && text.length <= maxEditionBytes) {
      const saved = await verifyEdition(JSON.parse(text), identity.publicKey);
      const current = snapshot.edition;
      if (!current || (saved.entries.length > current.entries.length && extendsEdition(saved, current))) set('saved', saved);
      return saved;
    }
  } catch {
    /* Corrupt storage and older editions cannot replace a verified issue. */
  }
}

async function restoreCache() {
  try {
    await restoreSaved(await accessEditionCache(savedKey));
  } catch {
    /* Persistent storage can be unavailable in this context. */
  }
}

export function initializeEdition() {
  initial ??= (async () => {
    try {
      accept(await fetchEdition(seedUrl), 'included');
    } catch {
      set('unavailable');
    }
    try {
      await restoreSaved(localStorage.getItem(savedKey));
    } catch {
      /* The original localStorage cache is optional. */
    }
    await restoreCache();
  })();
  return initial;
}

async function update() {
  await initializeEdition();
  if (rateLimited()) return;
  lastCheck = Date.now();
  set('checking');
  try {
    const remote = await fetchLatest();
    const value = JSON.stringify(remote.document);
    let stored: string | undefined;
    try {
      stored = await accessEditionCache(savedKey);
    } catch {
      accept(remote, 'current');
      return;
    }
    while (stored !== value) {
      requireExtension(remote, await restoreSaved(stored));
      requireExtension(remote, snapshot.edition);
      let observed: string | undefined;
      try {
        observed = await accessEditionCache(savedKey, { expected: stored, value });
      } catch {
        break; // Retain the verified issue in memory if storage is full or unavailable.
      }
      if (observed === stored) {
        try {
          localStorage.setItem(changedKey, remote.document.signature);
        } catch {
          /* Other tabs can also restore the committed issue on their next refresh. */
        }
        break;
      }
      stored = observed;
    }
    accept(remote, 'current');
  } catch {
    set('unavailable');
  }
}

export function refreshEdition(manual = false) {
  if (updating) return updating;
  if (!manual && Date.now() - lastCheck < 60_000) return Promise.resolve();
  updating = update().finally(() => {
    updating = undefined;
  });
  return updating;
}

export function watchEditionUpdates() {
  const refresh = () => {
    if (!document.hidden) void refreshEdition();
  };
  const storage = (event: StorageEvent) => {
    if (event.key === changedKey) void restoreCache();
    if (event.key === savedKey) void restoreSaved(event.newValue);
    if (event.key === limitKey) cooldown(Number(event.newValue));
  };
  window.addEventListener('online', refresh);
  window.addEventListener('focus', refresh);
  window.addEventListener('storage', storage);
  document.addEventListener('visibilitychange', refresh);
  return () => {
    window.removeEventListener('online', refresh);
    window.removeEventListener('focus', refresh);
    window.removeEventListener('storage', storage);
    document.removeEventListener('visibilitychange', refresh);
  };
}
