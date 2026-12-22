import { sourceVersion, type Article, type Version } from './article';
import type { Installed } from './issue-store';
import type { Selection } from './issue';
import type { Block } from './blocks';

export function selectionFor(title: string, entry: Installed) {
  return entry.issue.selections.find(({ passage }) => passage.original.title === title);
}

function selectedBlocks(article: Article, selection: Selection) {
  const {
    passage: { original, edits },
  } = selection;
  if (article.live !== original.live || article.baseline.wikipediaRevision !== original.revision) return;
  const parent = sourceVersion(article, original.version);
  const old = parent?.blocks[original.passage];
  if (!parent || old?.kind !== 'paragraph' || old.text !== original.quote) return;
  const edit = edits.at(-1)!;
  const blocks = parent.blocks.slice();
  blocks[original.passage] = { kind: 'paragraph', text: edit.wording };
  return { parent, blocks, edit };
}

function blockText(block: Block) {
  if (block.kind === 'paragraph') return block.text;
  const marks = '='.repeat(block.level);
  return marks + ' ' + block.text + ' ' + marks;
}

// Never graft an old edit onto a different snapshot. It remains readable at its signed link.
export function withIssues(article: Article, installed: Installed[]): Article {
  const added = new Map<string, Version>();
  for (const entry of installed) {
    const selection = selectionFor(article.title, entry);
    if (!selection) continue;
    const { cid } = selection;
    const same = added.get(cid);
    if (same) {
      same.groups.push(entry.issue.id);
      continue;
    }
    const selected = selectedBlocks(article, selection);
    if (!selected) continue;
    const { blocks, edit, parent } = selected;
    const body = blocks.map(blockText).join('\n\n');
    const change = { cid, parentCid: edit.parent, author: edit.author, createdAt: '', body, summary: edit.reason };
    added.set(cid, {
      cid,
      body,
      blocks,
      groups: [entry.issue.id],
      selection,
      acceptances: [],
      history: [change, ...parent.history],
    });
  }
  if (!added.size) return article;
  return { ...article, versions: [...article.versions.slice(0, -1), ...added.values(), article.versions.at(-1)!] };
}
