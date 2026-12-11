import { groups } from '../data/groups';
import type { Article, Revision, Version } from './article';
import { parseBlocks } from './blocks';
import type { VerifiedEdition } from './edition';

export function withEdition(article: Article, edition: VerifiedEdition | null): Article {
  const edits = edition?.entries.filter((entry) => entry.title === article.title);
  if (!edits?.length) return article;
  const baseline = article.versions.at(-1)!;
  const root = baseline.history[0];
  if (edits[0].parent !== root.cid) return article;
  const separator = root.body.indexOf('\n\n');
  const rest = separator < 0 ? '' : root.body.slice(separator);
  const author = groups.planetary.name;
  const history: Revision[] = edits
    .map((entry) => ({
      author,
      cid: entry.cid,
      parentCid: entry.parent,
      body: entry.lead + rest,
      sources: entry.sources,
      summary: entry.summary,
      createdAt: entry.createdAt,
    }))
    .reverse();
  const current = history[0];
  const version: Version = {
    cid: current.cid,
    body: current.body,
    blocks: parseBlocks(current.body),
    groups: ['planetary'],
    acceptances: [{ group: 'planetary', acceptedBy: author, acceptedAt: current.createdAt }],
    history: [...history, root],
  };
  return { ...article, versions: [...article.versions.slice(0, -1), version, baseline] };
}
