// Groups the reader follows, with the versions their editors approved. The last copy stays on this device, so an article
// opens with its group's version before any network request, and keeps it when nobody can be reached.
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { cidOf } from '../cid';
import { isFollowing, toggleFollow } from '../follows';
import type { Selection } from '../issue';
import type { Shelf } from '../issue-version';
import { readPassage } from '../passage';
import { askGroup } from './client';
import { addressPattern, type CommunityId, type Entry, type GroupRecord, type Problem } from './messages';

const prefix = 'infinipedia:group:';
const wait = 10 * 60_000;
export type Saved = { group: GroupRecord; selections: Selection[]; checkedAt: number };
type Snapshot = { ready: boolean; saved: Saved[] };
let snapshot: Snapshot = { ready: false, saved: [] };
let initializing: Promise<void> | undefined;
const states = new Map<string, 'checking' | Problem | undefined>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const communityId = (address: string): CommunityId => `community-${address}`;

// The signature is checked again after storage. Only approved versions can reach an article.
export async function selectionsOf(entries: Entry[]): Promise<Selection[]> {
  const read = await Promise.all(
    entries
      .filter((entry) => entry.standing === 'published')
      .map(async ({ token }) => {
        try {
          const passage = await readPassage(token);
          return { token, passage, cid: await cidOf(passage.edits.at(-1)!) };
        } catch {
          return;
        }
      }),
  );
  return read.filter((selection) => selection !== undefined);
}

function put(saved: Saved) {
  snapshot = { ready: snapshot.ready, saved: [saved, ...snapshot.saved.filter(({ group }) => group.address !== saved.group.address)] };
  notify();
}

function record(value: string | null): { group: GroupRecord; checkedAt: number } | undefined {
  try {
    const saved = JSON.parse(value ?? 'null');
    const { group, checkedAt } = saved;
    if (addressPattern.test(group.address) && typeof group.title === 'string' && Array.isArray(group.entries) && Number.isFinite(checkedAt)) return { group, checkedAt };
  } catch {
    // A damaged copy is replaced by the next successful check.
  }
}

async function restore() {
  const found: { group: GroupRecord; checkedAt: number }[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      const saved = key?.startsWith(prefix) ? record(localStorage.getItem(key)) : undefined;
      if (saved) found.push(saved);
    }
  } catch {
    // Without storage, a followed group loads from the network on each visit.
  }
  const saved = await Promise.all(found.map(async (entry) => ({ ...entry, selections: await selectionsOf(entry.group.entries) })));
  snapshot = { ready: true, saved };
  notify();
}

export function useCommunities() {
  const state = useSyncExternalStore(subscribe, () => snapshot);
  useEffect(() => {
    initializing ??= restore();
  }, []);
  return state;
}

export const useShelves = () => {
  const { saved } = useCommunities();
  return useMemo<Shelf[]>(() => saved.map(({ group, selections }) => ({ id: communityId(group.address), selections })), [saved]);
};

export const useCommunityStatus = (address: string) => useSyncExternalStore(subscribe, () => states.get(address));

// Seeing a group's page never follows it. A copy is stored only for groups the reader chose.
export async function checkGroup(address: string, force = false) {
  await (initializing ??= restore());
  const previous = snapshot.saved.find(({ group }) => group.address === address);
  if (states.get(address) === 'checking' || (!force && previous && Date.now() - previous.checkedAt < wait)) return;
  states.set(address, 'checking');
  notify();
  const { group, problem } = await askGroup({ type: 'group', address });
  states.set(address, group ? undefined : (problem ?? 'offline'));
  // A slow provider can answer with an older record than the one already saved.
  if (group && group.address === address && (!previous || group.updatedAt >= previous.group.updatedAt)) {
    put({ group, selections: await selectionsOf(group.entries), checkedAt: Date.now() });
    if (isFollowing(communityId(address))) keep(address);
  }
  notify();
}

function keep(address: string) {
  const saved = snapshot.saved.find(({ group }) => group.address === address);
  if (!saved) return;
  const { group, checkedAt } = saved;
  try {
    localStorage.setItem(prefix + address, JSON.stringify({ checkedAt, group: { ...group, entries: group.entries.filter(({ standing }) => standing === 'published') } }));
  } catch {
    // The versions stay available for this visit.
  }
}

export function followCommunity(address: string) {
  const id = communityId(address);
  if (isFollowing(id)) {
    try {
      localStorage.removeItem(prefix + address);
    } catch {
      // Unfollowing already stops the group's versions from being chosen.
    }
  } else keep(address);
  toggleFollow(id);
}
