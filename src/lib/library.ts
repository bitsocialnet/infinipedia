import { useSyncExternalStore } from 'react';
import { cidOf } from './cid';
import type { Passage } from './passage';

export type SavedVersion = { id: string; title: string; author: string; reason: string; token: string; savedAt: number };
const prefix = 'infinipedia:version:';
const listeners = new Set<() => void>();

function read() {
  const versions: SavedVersion[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix)) continue;
      try {
        const entry = JSON.parse(localStorage.getItem(key) ?? 'null') as SavedVersion;
        if (
          prefix + entry.id === key &&
          typeof entry.title === 'string' &&
          typeof entry.author === 'string' &&
          typeof entry.reason === 'string' &&
          typeof entry.token === 'string' &&
          /^[a-zA-Z0-9_-]+$/.test(entry.token) &&
          Number.isFinite(entry.savedAt)
        )
          versions.push(entry);
      } catch {
        // Skip just the damaged entry. Opening a version always re-verifies the link.
      }
    }
  } catch {
    return [];
  }
  return versions.sort((a, b) => b.savedAt - a.savedAt);
}

let snapshot: SavedVersion[] | undefined;
const get = () => (snapshot ??= read());

function refresh() {
  snapshot = read();
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(prefix)) refresh();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
    if (!listeners.size) snapshot = undefined;
  };
}

export function useLibrary() {
  return useSyncExternalStore(subscribe, get);
}

export async function saveVersion({ original, edits }: Passage, token: string) {
  const last = edits.at(-1)!;
  const id = await cidOf(last);
  const entry: SavedVersion = { id, title: original.title, author: last.author, reason: last.reason, token, savedAt: Date.now() };
  localStorage.setItem(prefix + id, JSON.stringify(entry));
  refresh();
}

export function forgetVersion(id: string) {
  localStorage.removeItem(prefix + id);
  refresh();
}
