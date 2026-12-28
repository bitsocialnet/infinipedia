import { sourceVersion, type Article, type Placed, type Revision, type Version } from './article';
import type { GroupId } from '../data/groups';
import type { Installed } from './issue-store';
import type { Selection } from './issue';
import type { Block } from './blocks';

// Signed passages one publisher offers for any article, newest first.
export type Shelf = { id: GroupId; selections: Selection[] };

export function selectionFor(title: string, entry: Installed) {
  return entry.issue.selections.find(({ passage }) => passage.original.title === title);
}

// A version starts from an exact paragraph. On the revision it was written for, that is the numbered one. After Wikipedia
// moves on, it still applies while the same paragraph stands once, word for word. Otherwise it stays at its signed link.
export function place(article: Article, { passage: { original } }: Selection): { parent: Version; index: number } | undefined {
  if (article.live !== original.live) return;
  const parent = sourceVersion(article, original.version);
  if (parent) {
    const old = parent.blocks[original.passage];
    if (article.baseline.wikipediaRevision !== original.revision || old?.kind !== 'paragraph' || old.text !== original.quote) return;
    return { parent, index: original.passage };
  }
  if (!article.live || article.baseline.wikipediaRevision === original.revision) return;
  for (const version of article.versions.toReversed()) {
    const matches = version.blocks.flatMap((block, index) => (block.kind === 'paragraph' && block.text === original.quote ? [index] : []));
    if (matches.length === 1) return { parent: version, index: matches[0] };
    if (matches.length) return;
  }
}

function blockText(block: Block) {
  if (block.kind === 'paragraph') return block.text;
  const marks = '='.repeat(block.level);
  return marks + ' ' + block.text + ' ' + marks;
}

function assemble(article: Article, { id, selections }: Shelf): Version | undefined {
  let parent: Version | undefined;
  const placed: Placed[] = [];
  for (const selection of selections) {
    if (selection.passage.original.title !== article.title) continue;
    const spot = place(article, selection);
    // The newest passage picks the starting version. Older ones fill the paragraphs it left alone.
    if (!spot || (parent && spot.parent !== parent) || placed.some(({ index }) => index === spot.index)) continue;
    parent = spot.parent;
    placed.push({ ...selection, index: spot.index });
  }
  if (!parent) return;
  const blocks = parent.blocks.slice();
  const history: Revision[] = parent.history.slice();
  for (const { passage, index, cid } of placed.toReversed()) {
    const edit = passage.edits.at(-1)!;
    blocks[index] = { kind: 'paragraph', text: edit.wording };
    history.unshift({ cid, parentCid: edit.parent, author: edit.author, createdAt: '', body: blocks.map(blockText).join('\n\n'), summary: edit.reason });
  }
  return { cid: placed.map(({ cid }) => cid).join('+'), body: history[0].body, blocks, groups: [id], selections: placed, parent, history };
}

export function withShelves(article: Article, shelves: Shelf[]): Article {
  const added = new Map<string, Version>();
  for (const shelf of shelves) {
    const version = assemble(article, shelf);
    if (!version) continue;
    const same = added.get(version.cid);
    if (same) same.groups.push(shelf.id);
    else added.set(version.cid, version);
  }
  if (!added.size) return article;
  return { ...article, versions: [...article.versions.slice(0, -1), ...added.values(), article.versions.at(-1)!] };
}

export const issueShelves = (installed: Installed[]): Shelf[] => installed.map(({ issue }) => ({ id: issue.id, selections: issue.selections }));
