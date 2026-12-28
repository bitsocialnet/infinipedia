// The points of view a reader chose, in order, kept in localStorage. An article opens with the first one that covers it.
// Whatever comes after Wikipedia (`baseline`) was added for its updates and waits in the article's menu.
import { useSyncExternalStore } from 'react';
import { defaultFollows, editorialGroupIds, isCommunityId, isIssueId, type GroupId } from '../data/groups';

const storageKey = 'infinipedia:follows';
const isAdded = (id: unknown) => isIssueId(id) || isCommunityId(id);
const listeners = new Set<() => void>();

function read(): GroupId[] {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as unknown;
    if (Array.isArray(stored)) return stored.filter((id): id is GroupId => id === 'baseline' || editorialGroupIds.includes(id as GroupId) || isAdded(id));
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
  if (snapshot.includes(group)) write(snapshot.filter((id) => id !== group));
  else write([...(snapshot.length ? snapshot : ['baseline' as const]), group]);
}

export function openFirst(group: GroupId) {
  const added = snapshot.filter((id) => id !== group && isAdded(id));
  write(group === 'baseline' ? ['baseline', ...added] : [group, 'baseline', ...added]);
}
