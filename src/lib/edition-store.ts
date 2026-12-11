import { useSyncExternalStore } from 'react';
import identity from '../data/planetary-identity.json';
import { extendsEdition, maxEditionBytes, verifyEdition, type SignedEdition, type VerifiedEdition } from './edition';

const savedKey = 'infinipedia:planetary-desk:' + identity.publicKey;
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

function accept(next: VerifiedEdition, status: Status) {
  const previous = snapshot.edition;
  if (previous && !extendsEdition(next, previous)) throw new Error('Index does not extend the last verified issue.');
  set(status, previous?.document.signature === next.document.signature ? previous : next);
}

async function restoreSaved() {
  try {
    const text = localStorage.getItem(savedKey);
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

export function initializeEdition() {
  initial ??= (async () => {
    try {
      accept(await fetchEdition(seedUrl), 'included');
    } catch {
      set('unavailable');
    }
    await restoreSaved();
  })();
  return initial;
}

async function update() {
  await initializeEdition();
  set('checking');
  try {
    const remote = await fetchEdition(remoteUrl);
    const acceptRemote = async () => {
      const saved = await restoreSaved();
      if (saved && !extendsEdition(remote, saved)) throw new Error('Index does not extend the saved issue.');
      accept(remote, 'current');
    };
    // Verification yields. Hold the origin-wide lock from the cache read through the write.
    if (navigator.locks) {
      await navigator.locks.request(savedKey, async () => {
        await acceptRemote();
        try {
          localStorage.setItem(savedKey, JSON.stringify(remote.document));
        } catch {
          /* Keep this visit's verified edition. */
        }
      });
    } else {
      await acceptRemote();
    }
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
    if (event.key === savedKey) void restoreSaved();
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
