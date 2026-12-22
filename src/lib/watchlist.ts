import { useSyncExternalStore } from 'react';
import { retryArticle } from './article';
import { currentRevisions } from './wiki-history';

type Watch = { title: string; revision: number; id: string; latest?: number; checked?: number };
const prefix = 'infinipedia:watch:';
const key = (title: string) => prefix + title;
const checkPrefix = 'infinipedia:checked:';
const resultKey = (id: string) => checkPrefix + id;
const listeners = new Set<() => void>();
let snapshot: Watch[] | undefined;

function read(title: string) {
  try {
    const watch = JSON.parse(localStorage.getItem(key(title)) ?? 'null') as Watch;
    if (watch?.title === title && !title.includes('|') && typeof watch.id === 'string' && Number.isSafeInteger(watch.revision) && watch.revision > 0) {
      const result = JSON.parse(localStorage.getItem(resultKey(watch.id)) ?? 'null') as Watch | null;
      if (result && Number.isFinite(result.checked) && (result.latest === undefined || (Number.isSafeInteger(result.latest) && result.latest > 0))) {
        return { ...watch, latest: result.latest, checked: result.checked };
      }
      return watch;
    }
  } catch {
    /* Ignore malformed local entries. */
  }
}
function list() {
  const all: Watch[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const name = localStorage.key(i);
      if (!name?.startsWith(prefix)) continue;
      const entry = read(name.slice(prefix.length));
      if (entry) all.push(entry);
    }
  } catch {
    /* Storage can be disabled. */
  }
  return all.sort((a, b) => a.title.localeCompare(b.title));
}
const get = () => (snapshot ??= list());

function refresh() {
  snapshot = list();
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const storage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith(prefix) || event.key.startsWith(checkPrefix)) refresh();
  };
  window.addEventListener('storage', storage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', storage);
    if (!listeners.size) snapshot = undefined;
  };
}

export const useWatchlist = () => useSyncExternalStore(subscribe, get);

export function watch(title: string, revision: number) {
  const previous = read(title);
  localStorage.setItem(key(title), JSON.stringify({ title, revision, id: crypto.randomUUID() }));
  if (previous) localStorage.removeItem(resultKey(previous.id));
  refresh();
}
export function unwatch(title: string) {
  const previous = read(title);
  localStorage.removeItem(key(title));
  if (previous) localStorage.removeItem(resultKey(previous.id));
  refresh();
}

export async function checkWatched(signal: AbortSignal) {
  const original = list();
  const latest = await currentRevisions(
    original.map((entry) => entry.title),
    signal,
  );
  signal.throwIfAborted();
  try {
    for (const entry of original) {
      const current = read(entry.title);
      // Changing the reviewed point, removing or re-adding a watch invalidates outstanding checks.
      if (current?.id !== entry.id || current.checked !== entry.checked) continue;
      if (latest.has(entry.title)) {
        retryArticle(entry.title, true);
        retryArticle(entry.title, false);
      }
      // A delayed reply only writes status for its watch ID. It cannot resurrect a removed title.
      localStorage.setItem(resultKey(entry.id), JSON.stringify({ latest: latest.get(entry.title), checked: Date.now() }));
      if (read(entry.title)?.id !== entry.id) localStorage.removeItem(resultKey(entry.id));
    }
  } finally {
    refresh();
  }
}
