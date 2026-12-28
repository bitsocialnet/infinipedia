// Resolves a title into its Wikipedia baseline and the bundled guide opening. Signed editions and groups are
// layered on top in edition-version.ts and issue-version.ts, where publishers of the same version share one entry.
import { excerptFor, type BaselineSnapshot } from '../data/excerpts';
import { groups, type GroupId } from '../data/groups';
import { guideForTitle } from '../data/guides';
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
  // Whether the baseline was fetched from Wikipedia just now rather than read from a pinned excerpt.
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
  const guide = guideForTitle(baseline.title);
  const defaults = [baselineVersion];
  if (guide && baselineVersion.blocks[0]?.kind === 'paragraph') {
    // A bundled editorial overlay replaces only the opening paragraph. Keep all later links and references.
    const sources = guide.sides.map((side) => side.source);
    const blocks: Block[] = [{ kind: 'paragraph', text: guide.lead }, ...baselineVersion.blocks.slice(1)];
    const body = guide.lead + root.body.slice(baselineVersion.blocks[0].text.length);
    const overlay = { author: groups.guides.name, lead: guide.lead, sources, summary: guide.question };
    const cid = await cidOf({ parent: root.cid, ...overlay });
    const guideSource = sourceId ? await cidOf({ parent: sourceId, ...overlay }) : undefined;
    const revision = { author: groups.guides.name, cid, parentCid: root.cid, body, sources, summary: guide.question, createdAt: '' };
    defaults.unshift({ cid, sourceId: guideSource, body, blocks, groups: ['guides'], history: [revision, root] });
  }
  return { title: baseline.title, baseline, live, versions: defaults };
}

// Wikipedia titles start with a capital letter and use spaces; URLs use underscores.
export const titleFromPath = (path: string) => {
  const title = path.replace(/_/g, ' ').trim();
  return title.charAt(0).toUpperCase() + title.slice(1);
};
export const pathForTitle = (title: string) => encodeURIComponent(title.replace(/ /g, '_'));

// React's use() must see the same promise on the render after suspension, including on failure.
const cache = new Map<string, Promise<ArticleResult>>();
const cacheKey = (title: string, full: boolean, revision?: number) => JSON.stringify([full && revision ? null : title, full, revision]);

export function retryArticle(title: string, full: boolean, revision?: number) {
  cache.delete(cacheKey(title, full, revision));
}

async function resolve(title: string, full: boolean, revision?: number): Promise<ArticleResult> {
  const excerpt = full ? undefined : excerptFor(title);
  if (excerpt) return { status: 'ok', article: await buildArticle(excerpt, false) };
  try {
    const baseline = await fetchBaseline(title, revision);
    if (!baseline) return { status: 'missing', title };
    // A redirect such as "134340 Pluto" lands on a title with a pinned excerpt.
    const redirected = full ? undefined : excerptFor(baseline.title);
    return { status: 'ok', article: await buildArticle(redirected ?? baseline, !redirected) };
  } catch (error) {
    return { status: 'error', title, message: error instanceof Error ? error.message : String(error) };
  }
}

export function loadArticle(title: string, full = false, revision?: number) {
  const key = cacheKey(title, full, revision);
  let pending = cache.get(key);
  if (!pending) {
    pending = resolve(title, full, revision);
    // A single large article can contain thousands of text runs. Keep a small recent set.
    if (cache.size >= 12) cache.delete(cache.keys().next().value!);
  } else {
    cache.delete(key);
  }
  cache.set(key, pending);
  return pending;
}

export const versionFor = (article: Article, group: GroupId) => article.versions.find((version) => version.groups.includes(group));

// Older live links and pinned excerpts identify the exact rendered version.
export const sourceVersion = (article: Article, id: string) => article.versions.find((version) => version.sourceId === id || version.cid === id);
