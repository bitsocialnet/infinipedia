import { diffArrays, diffWords } from 'diff';
import { blockKey, type Block } from './blocks';

// A stretch of two versions: either identical blocks, or blocks that differ (one side may be empty when a
// version adds or drops paragraphs).
export type Row = { type: 'same'; blocks: Block[] } | { type: 'changed'; left: Block[]; right: Block[] };

export function compareBlocks(left: Block[], right: Block[]): Row[];
export function compareBlocks(left: Block[], right: Block[], maxEditLength: number): Row[] | undefined;
export function compareBlocks(left: Block[], right: Block[], maxEditLength?: number): Row[] | undefined {
  const a = left.map(blockKey);
  const b = right.map(blockKey);
  const changes = maxEditLength ? diffArrays(a, b, { maxEditLength }) : diffArrays(a, b);
  if (!changes) return;
  const rows: Row[] = [];
  let leftIndex = 0;
  let rightIndex = 0;
  for (const change of changes) {
    const count = change.count ?? change.value.length;
    if (change.removed) {
      rows.push({ type: 'changed', left: left.slice(leftIndex, leftIndex + count), right: [] });
      leftIndex += count;
    } else if (change.added) {
      const previous = rows.at(-1);
      const added = right.slice(rightIndex, rightIndex + count);
      // A removal followed by an addition is one replaced passage.
      if (previous?.type === 'changed' && previous.right.length === 0) previous.right = added;
      else rows.push({ type: 'changed', left: [], right: added });
      rightIndex += count;
    } else {
      rows.push({ type: 'same', blocks: left.slice(leftIndex, leftIndex + count) });
      leftIndex += count;
      rightIndex += count;
    }
  }
  return rows;
}

// For reading one version with notes in the margin: for each block of `current`, what `other` has in its
// place. Blocks where `other` matches are absent from the map. `changed` with an empty `replacedBy` means
// `other` drops the block; `insertedAfter` holds blocks only `other` has, right after this one.
export type MarginNote = { changed: boolean; replacedBy: Block[]; insertedAfter: Block[] };

export function marginNotes(current: Block[], other: Block[]): Map<number, MarginNote> {
  const notes = new Map<number, MarginNote>();
  const noteAt = (index: number) => {
    let note = notes.get(index);
    if (!note) {
      note = { changed: false, replacedBy: [], insertedAfter: [] };
      notes.set(index, note);
    }
    return note;
  };
  let index = 0;
  for (const row of compareBlocks(current, other)) {
    if (row.type === 'same') {
      index += row.blocks.length;
      continue;
    }
    if (row.left.length === 0) {
      noteAt(Math.max(0, index - 1)).insertedAfter.push(...row.right);
      continue;
    }
    // Pair replaced blocks one to one; extra replacement blocks go with the last replaced block.
    row.left.forEach((_, offset) => {
      const last = offset === row.left.length - 1;
      const note = noteAt(index + offset);
      note.changed = true;
      note.replacedBy.push(...(last ? row.right.slice(offset) : row.right.slice(offset, offset + 1)));
    });
    index += row.left.length;
  }
  return notes;
}

export type WordPart = { text: string; change: 'same' | 'removed' | 'added' };

const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length;

// diffWords keeps every shared "a" and "the", which chops a rewritten sentence into fragments. Short
// shared stretches between two changes are folded into the change, so each changed run reads as the
// old wording struck through followed by the new wording.
export function wordDiff(before: string, after: string): WordPart[] {
  // For a complete rewrite, show both paragraphs instead of doing unbounded word alignment on every keystroke.
  const diff = diffWords(before, after, { maxEditLength: 240 });
  if (!diff)
    return [
      { text: before, change: 'removed' },
      { text: after, change: 'added' },
    ];
  const parts = diff.map((part): WordPart => ({ text: part.value, change: part.added ? 'added' : part.removed ? 'removed' : 'same' }));
  const out: WordPart[] = [];
  let removed = '';
  let added = '';
  const flush = () => {
    if (removed) out.push({ text: removed, change: 'removed' });
    if (added) out.push({ text: added, change: 'added' });
    removed = '';
    added = '';
  };
  parts.forEach((part, index) => {
    if (part.change === 'removed') removed += part.text;
    else if (part.change === 'added') added += part.text;
    else if ((removed || added) && parts[index + 1] && wordsIn(part.text) <= 2) {
      removed += part.text;
      added += part.text;
    } else {
      flush();
      out.push(part);
    }
  });
  flush();
  return out;
}

export function countWords(parts: WordPart[], change: WordPart['change']) {
  return parts.filter((part) => part.change === change).reduce((total, part) => total + wordsIn(part.text), 0);
}
