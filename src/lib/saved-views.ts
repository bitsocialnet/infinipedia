import { useEffect, useState } from 'react';
import { cidOf } from './cid';
import type { Selection } from './issue';
import type { Shelf } from './issue-version';
import { useLibrary, type SavedVersion } from './library';
import { readPassage } from './passage';

const opened = new Map<string, Promise<Selection | null>>();

function open({ id, title, token }: SavedVersion) {
  const known = opened.get(id);
  if (known) return known;
  const checked = readPassage(token).then(
    async (passage) => (passage.original.title === title && (await cidOf(passage.edits.at(-1)!)) === id ? { cid: id, token, passage } : null),
    () => null,
  );
  opened.set(id, checked);
  return checked;
}

// An edit the reader wrote or kept is a point of view of its own, on this device only.
export function useSavedShelves(title: string): { ready: boolean; shelves: Shelf[] } {
  const entries = useLibrary();
  const [found, setFound] = useState<{ entries: SavedVersion[]; title: string; shelves: Shelf[] }>();
  useEffect(() => {
    let active = true;
    void Promise.all(entries.filter((entry) => entry.title === title).map(open)).then((selections) => {
      if (active)
        setFound({ entries, title, shelves: selections.flatMap((selection) => (selection ? [{ id: `saved-${selection.cid}` as const, selections: [selection] }] : [])) });
    });
    return () => {
      active = false;
    };
  }, [entries, title]);
  const ready = (found?.entries === entries && found.title === title) || !entries.some((entry) => entry.title === title);
  return { ready, shelves: found?.title === title ? found.shelves : [] };
}
