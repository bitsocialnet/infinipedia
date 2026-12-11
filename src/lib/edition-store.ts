import { useSyncExternalStore } from 'react';
import identity from '../data/planetary-identity.json';
import { extendsEdition, maxEditionBytes, verifyEdition, type SignedEdition, type VerifiedEdition } from './edition';
import { accessEditionCache } from './edition-cache';

const savedKey = 'infinipedia:planetary-desk:' + identity.publicKey;
const changedKey = savedKey + ':changed';
const remoteUrl = import.meta.env.VITE_PLANETARY_EDITION_URL || `https://${identity.ipns}.ipns.dweb.link/`;
const seedUrl = new URL('./editions/planetary-desk.json', document.baseURI).href;

type Status = 'loading' | 'included' | 'saved' | 'checking' | 'current' | 'unavailable';
let snapshot: { edition: VerifiedEdition | null; status: Status } = { edition: null, status: 'loading' };
const listeners = new Set<() => void>();
let initial: Promise<void> | undefined;
let updating: Promise<void> | undefined;
let checkAgain = false;

function set(status: Status, edition = snapshot.edition) {
  snapshot = { status, edition };
  for (const listener of listeners) listener();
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

// Bound the decoded response even when a gateway streams it without a Content-Length.
async function fetchEdition(url: string) {
  const response = await fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) });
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
  set('checking');
  try {
    const remote = await fetchEdition(remoteUrl);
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

export function refreshEdition() {
  if (updating) {
    checkAgain = true;
    return updating;
  }
  updating = (async () => {
    do {
      checkAgain = false;
      await update();
    } while (checkAgain);
  })().finally(() => {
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
