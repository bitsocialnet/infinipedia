// The groups a reader follows, in order of preference, kept in localStorage. The first followed group that
// publishes a version of an article is the one the reader sees; the baseline is always the last fallback.
import { useSyncExternalStore } from 'react';
import { defaultFollows, editorialGroupIds, isCommunityId, isIssueId, type GroupId } from '../data/groups';

const storageKey = 'infinipedia:follows';
const listeners = new Set<() => void>();

function read(): GroupId[] {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as unknown;
    if (Array.isArray(stored)) return stored.filter((id): id is GroupId => editorialGroupIds.includes(id as GroupId) || isIssueId(id) || isCommunityId(id));
  } catch {
    // Unreadable storage falls back to the defaults below.
  }
  return defaultFollows;
}

let snapshot = read();

function write(next: GroupId[]) {
  snapshot = next;
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    // Private windows may refuse storage; the choice still holds for this visit.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeFollows(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== storageKey) return;
    snapshot = read();
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export const isFollowing = (group: GroupId) => snapshot.includes(group);

export function useFollows() {
  return useSyncExternalStore(subscribeFollows, () => snapshot);
}

export function toggleFollow(group: GroupId) {
  write(snapshot.includes(group) ? snapshot.filter((id) => id !== group) : [group, ...snapshot]);
}

export function moveFollow(group: GroupId, direction: -1 | 1) {
  const from = snapshot.indexOf(group);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= snapshot.length) return;
  const next = [...snapshot];
  [next[from], next[to]] = [next[to], next[from]];
  write(next);
}

export function resetFollows() {
  write(defaultFollows);
}
