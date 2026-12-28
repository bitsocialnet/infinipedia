// Resolves a title into its Wikipedia text and the points of view bundled with the reader. Signed editions and groups
// are layered on top in edition-version.ts and issue-version.ts, where publishers of the same text share one entry.
import { excerptFor, type BaselineSnapshot } from '../data/excerpts';
import { sideIds, type GroupId } from '../data/groups';
import { guideForTitle, guideWriter } from '../data/guides';
import { parseBlocks, type Block } from './blocks';
import { baselineRecord } from './baseline-record';
import type { EditionSource } from './edition';
import type { Selection } from './issue';
import { cidOf } from './cid';
import { fetchBaseline } from './wikipedia';

export type Revision = {
  cid: string;
  parentCid: string | null;
  body: string;
  author: string;
  summary: string;
  createdAt: string;
  // Only on the baseline revision: the Wikipedia revision it was imported from.
  wikipediaRevision?: number;
  sources?: EditionSource[];
};

// Where a signed passage sits in the article on screen. It moves when Wikipedia adds or removes paragraphs above it.
export type Placed = Selection & { index: number };

export type Version = {
  cid: string;
  // A live source can render differently as Wikipedia templates change.
  // Keep its revision identity separate from the CID of the rendered text.
  sourceId?: string;
  body: string;
  blocks: Block[];
  groups: GroupId[];
  // The current revision first, back to the baseline import.
  history: Revision[];
  // Editions and groups publish signed passages. A second writer can continue each exact chain.
  selections?: Placed[];
  // The version those passages were written over.
  parent?: Version;
};

export type Article = {
  title: string;
  baseline: BaselineSnapshot;
  // Whether the text was fetched from Wikipedia just now. The few saved excerpts stand in when Wikipedia is out of reach.
  live: boolean;
  versions: Version[];
};

export type ArticleResult = { status: 'ok'; article: Article } | { status: 'missing'; title: string } | { status: 'error'; title: string; message: string };

async function baselineRevision(baseline: BaselineSnapshot): Promise<Revision> {
  const record = baselineRecord(baseline);
  return { ...record, cid: await cidOf(record), parentCid: null };
}

async function buildArticle(baseline: BaselineSnapshot, live: boolean): Promise<Article> {
  const root = await baselineRevision(baseline);
  const sourceId = live ? await cidOf({ wiki: 'en.wikipedia.org', title: baseline.title, revision: baseline.wikipediaRevision }) : undefined;
  const baselineVersion: Version = {
    cid: root.cid,
    sourceId,
    body: root.body,
    blocks: baseline.reading?.blocks ?? parseBlocks(root.body),
    groups: ['baseline'],
    history: [root],
  };
  const versions = [baselineVersion];
  const guide = guideForTitle(baseline.title);
  if (guide && baselineVersion.blocks[0]?.kind === 'paragraph') {
    // Our own points of view replace only the opening paragraph. Keep all later links and references.
    const openings: { group: GroupId; lead: string; sources: EditionSource[] }[] = [
      { group: 'guides', lead: guide.lead, sources: guide.sides.map((side) => side.source) },
    ];
    guide.sides.forEach(({ opening, source }, index) => {
      if (opening) openings.push({ group: sideIds[index], lead: opening, sources: [source] });
    });
    for (const { group, lead, sources } of openings) {
      const overlay = { author: guideWriter, lead, sources, summary: guide.question };
      const cid = await cidOf({ parent: root.cid, ...overlay });
      const { blocks, body } = withOpening(baselineVersion, lead);
      const revision = { author: guideWriter, cid, parentCid: root.cid, body, sources, summary: guide.question, createdAt: '' };
      versions.unshift({
        cid,
        sourceId: sourceId && (await cidOf({ parent: sourceId, ...overlay })),
        body,
        blocks,
        groups: [group],
        history: [revision, root],
      });
    }
  }
  return { title: baseline.title, baseline, live, versions };
}

export function withOpening({ body, blocks }: Version, lead: string): { body: string; blocks: Block[] } {
  return { body: lead + body.slice(blocks[0].text.length), blocks: [{ kind: 'paragraph', text: lead }, ...blocks.slice(1)] };
}

// Wikipedia titles start with a capital letter and use spaces; URLs use underscores.
export const titleFromPath = (path: string) => {
  const title = path.replace(/_/g, ' ').trim();
  return title.charAt(0).toUpperCase() + title.slice(1);
};
export const pathForTitle = (title: string) => encodeURIComponent(title.replace(/ /g, '_'));

// React's use() must see the same promise on the render after suspension, including on failure.
const cache = new Map<string | number, Promise<ArticleResult>>();
const cacheKey = (title: string, revision?: number) => revision ?? title;

export function retryArticle(title: string, revision?: number) {
  cache.delete(cacheKey(title, revision));
}

async function resolve(title: string, revision?: number): Promise<ArticleResult> {
  try {
    const baseline = await fetchBaseline(title, revision);
    return baseline ? { status: 'ok', article: await buildArticle(baseline, true) } : { status: 'missing', title };
  } catch (error) {
    const excerpt = revision ? undefined : excerptFor(title);
    if (excerpt) return { status: 'ok', article: await buildArticle(excerpt, false) };
    return { status: 'error', title, message: error instanceof Error ? error.message : String(error) };
  }
}

// Older signed links quote the saved excerpt itself.
export async function loadExcerpt(title: string): Promise<ArticleResult> {
  const excerpt = excerptFor(title);
  return excerpt ? { status: 'ok', article: await buildArticle(excerpt, false) } : { status: 'missing', title };
}

export function loadArticle(title: string, revision?: number) {
  const key = cacheKey(title, revision);
  let pending = cache.get(key);
  if (!pending) {
    pending = resolve(title, revision);
    // A single large article can contain thousands of text runs. Keep a small recent set.
    if (cache.size >= 12) cache.delete(cache.keys().next().value!);
  } else {
    cache.delete(key);
  }
  cache.set(key, pending);
  return pending;
}

export const versionFor = (article: Article, group: GroupId) => article.versions.find((version) => version.groups.includes(group));

// The order of the points of view menu: Wikipedia, then each side, then everyone else.
const menuOrder: GroupId[] = ['baseline', ...sideIds, 'planetary', 'guides'];
const rank = ({ groups }: Version) => menuOrder.indexOf(groups[0]) + 1 || menuOrder.length + 1;
export const viewsOf = (article: Article) => article.versions.toSorted((a, b) => rank(a) - rank(b));

// Older live links and saved excerpts identify the exact rendered version.
export const sourceVersion = (article: Article, id: string) => article.versions.find((version) => version.sourceId === id || version.cid === id);
