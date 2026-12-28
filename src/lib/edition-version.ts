import { groups } from '../data/groups';
import { withOpening, type Article, type Revision, type Version } from './article';
import type { VerifiedEdition } from './edition';

// A signed opening was written over a saved excerpt. Over the current article it still replaces only the first paragraph.
export function withEdition(article: Article, edition: VerifiedEdition | null): Article {
  const edits = edition?.entries.filter((entry) => entry.title === article.title);
  if (!edits?.length) return article;
  const baseline = article.versions.at(-1)!;
  const root = baseline.history[0];
  if (baseline.blocks[0]?.kind !== 'paragraph' || (!article.live && edits[0].parent !== root.cid)) return article;
  const history: Revision[] = edits
    .map((entry) => ({
      author: groups.planetary.name,
      cid: entry.cid,
      parentCid: entry.parent,
      body: withOpening(baseline, entry.lead).body,
      sources: entry.sources,
      summary: entry.summary,
      createdAt: entry.createdAt,
    }))
    .reverse();
  const version: Version = { cid: history[0].cid, ...withOpening(baseline, edits.at(-1)!.lead), groups: ['planetary'], history: [...history, root] };
  return { ...article, versions: [...article.versions.slice(0, -1), version, baseline] };
}
