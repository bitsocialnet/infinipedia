import { useAccount } from './accounts/client';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { accessEditionCache } from './edition-cache';
import { readIssue, succeeds, validFeed, type Issue, type IssueId } from './issue';
import { isFollowing, subscribeFollows } from './follows';
import { maxToken } from './link';

const key = 'infinipedia:personal-editions:v1';
type Saved = { mine: boolean; token: string; past: string[] };
export type Installed = { mine: boolean; issue: Issue; past: string[] };
type Snapshot = { ready: boolean; entries: Installed[]; error: string };
let snapshot: Snapshot = { ready: false, entries: [], error: '' };
let stored: string | undefined;
let initializing: Promise<void> | undefined;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((callback) => callback());
const subscribe = (callback: () => void) => {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
};
const get = () => snapshot;

function set(entries: Installed[], raw: string | undefined) {
  stored = raw;
  snapshot = { ready: true, entries, error: '' };
  notify();
}

let readNumber = 0;
async function restore() {
  const current = ++readNumber;
  try {
    const raw = await accessEditionCache(key);
    if (current !== readNumber || (snapshot.ready && !snapshot.error && stored === raw)) return;
    const records: Saved[] = JSON.parse(raw ?? '[]');
    const entries: Installed[] = [];
    for (const { mine, token, past } of records) {
      const issue = await readIssue(token);
      entries.push({ mine: mine === true, issue, past: past.filter((prior) => typeof prior === 'string' && prior.length <= maxToken && /^[a-zA-Z0-9_-]+$/.test(prior)) });
    }
    if (current === readNumber) set(entries, raw);
  } catch {
    if (current !== readNumber) return;
    snapshot = { ...snapshot, ready: true, error: 'Could not load your saved collections. Check your browser’s site storage.' };
    notify();
  }
}

export function useIssues() {
  const state = useSyncExternalStore(subscribe, get);
  useEffect(() => {
    initializing ??= restore();
  }, []);
  const { ready, account } = useAccount();
  // Persist only the legacy guest ownership flag. Signed-in authority is
  // derived from the verified publisher key, even for a file from another device.
  return useMemo(() => {
    if (!ready) return { ...state, ready: false };
    if (!account) return state;
    return { ...state, entries: state.entries.map((entry) => ({ ...entry, mine: entry.issue.index.publicKey === account.publicKey })) };
  }, [ready, account, state]);
}

export function useIssueChanges() {
  useEffect(() => {
    const stop = subscribeFollows(() => {
      for (const [id, request] of requests) {
        if (isFollowing(id)) continue;
        requests.delete(id);
        states.delete(id);
        checked.delete(id);
        request.abort();
        notify();
      }
    });
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) void restore();
    };
    window.addEventListener('storage', sync);
    return () => {
      stop();
      window.removeEventListener('storage', sync);
    };
  }, []);
}

// A concurrent change to a different publisher can be merged after verifying the latest
// collection. Do not overwrite a newer issue or bring back an edition removed in another tab.
async function commit(id: IssueId, previous?: Installed, next?: Installed, signal?: AbortSignal) {
  for (;;) {
    if (snapshot.error) throw new Error(snapshot.error);
    signal?.throwIfAborted();
    const current = snapshot.entries.find((entry) => entry.issue.id === id);
    if (current?.issue.cid === next?.issue.cid) return;
    if (current?.issue.cid !== previous?.issue.cid) throw new Error('Another tab updated this collection. Check the latest update and try again.');
    const expected = stored;
    const entries = snapshot.entries.filter((entry) => entry.issue.id !== id);
    if (next) entries.unshift(next);
    const value = JSON.stringify(entries.map(({ mine, issue, past }) => ({ mine, token: issue.token, past })));
    const observed = await accessEditionCache(key, { expected, value });
    if (observed !== expected) {
      await restore();
      continue;
    }
    if (stored !== expected) await restore();
    else {
      ++readNumber;
      set(entries, value);
    }
    try {
      localStorage.setItem(key, crypto.randomUUID());
    } catch {
      /* The saved edition is still available after a reload. */
    }
    return;
  }
}

// A follow records a key, never a display name. Older links are readable but cannot displace a newer issue.
export async function keepIssue(issue: Issue, mine = false, signal?: AbortSignal) {
  await (initializing ??= restore());
  const previous = snapshot.entries.find((entry) => entry.issue.id === issue.id);
  if (previous?.issue.cid === issue.cid) return;
  if (previous && !succeeds(issue, previous.issue)) throw new Error('This update does not continue the collection you saved. Open the latest one from Points of view.');
  const next = { mine: mine || !!previous?.mine, issue, past: previous ? [previous.issue.token, ...previous.past] : [] };
  await commit(issue.id, previous, next, signal);
}

export async function removeIssue(id: IssueId) {
  await commit(
    id,
    snapshot.entries.find((entry) => entry.issue.id === id),
  );
}

type Status = 'checking' | 'current' | 'unavailable' | 'updated';
const states = new Map<IssueId, Status>();
const requests = new Map<IssueId, AbortController>();
const checked = new Map<IssueId, number>();
export function useIssueStatus(id: IssueId) {
  return useSyncExternalStore(subscribe, () => states.get(id));
}

async function fetchIssue(feed: string, signal: AbortSignal) {
  if (!validFeed(feed)) throw new Error('No update address.');
  const response = await fetch(feed, {
    cache: 'no-store',
    redirect: 'error',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  });
  if (!response.ok || !response.body) throw new Error('Issue unavailable.');
  const stream = response.body.getReader();
  let text = '';
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for (;;) {
    const { done, value } = await stream.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    if (text.length > maxToken + 256) {
      await stream.cancel();
      throw new Error('Issue too large.');
    }
  }
  const doc = JSON.parse(text + decoder.decode());
  return readIssue(doc.issue);
}

export async function checkIssue(issue: Issue, manual = false) {
  const { id, index } = issue;
  if (!index.feed || requests.has(id) || !isFollowing(id)) return;

  if (!manual && Date.now() - (checked.get(id) ?? 0) < 600_000) return;
  const request = new AbortController();
  requests.set(id, request);
  checked.set(id, Date.now());
  states.set(id, 'checking');
  notify();
  try {
    const next = await fetchIssue(index.feed, request.signal);
    request.signal.throwIfAborted();
    const current = snapshot.entries.find((entry) => entry.issue.id === id)?.issue;
    if (!current || next.id !== current.id || current.index.feed !== next.index.feed || next.index.feed !== index.feed) throw new Error('Unexpected edition.');
    if (next.cid === current.cid) states.set(id, 'current');
    else {
      await keepIssue(next, false, request.signal);
      if (!request.signal.aborted) states.set(id, 'updated');
    }
  } catch {
    if (!request.signal.aborted) states.set(id, 'unavailable');
  } finally {
    if (requests.get(id) === request) requests.delete(id);
    notify();
  }
}
