// Resolves a title into its versions: the Wikipedia baseline plus every group that publishes its own
// revision. Groups whose current revisions have the same CID publish the same version and are grouped.
import { curatedArticles, type BaselineSnapshot, type CuratedArticle, type ProposalSpec } from '../data/articles';
import { groups, type GroupId } from '../data/groups';
import { guideForTitle } from '../data/guides';
import { applyEdits, parseBlocks, type Block } from './blocks';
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

export type Acceptance = { group: GroupId; acceptedBy: string; acceptedAt: string; adoptedFrom?: GroupId };

export type Version = {
  cid: string;
  // A live source can render differently as Wikipedia templates change.
  // Keep its revision identity separate from the CID of the rendered text.
  sourceId?: string;
  body: string;
  blocks: Block[];
  groups: GroupId[];
  acceptances: Acceptance[];
  // The current revision first, back to the baseline import.
  history: Revision[];
  // Personal editions select a signed passage. A second writer can continue that exact chain.
  selection?: Selection;
};

export type Proposal = Omit<ProposalSpec, 'parent' | 'edits' | 'hoursAfterBaseline'> & { cid: string; parentCid: string; body: string; createdAt: string };

export type Article = {
  title: string;
  baseline: BaselineSnapshot;
  // Whether the baseline was fetched from Wikipedia just now rather than read from the demo snapshot.
  live: boolean;
  versions: Version[];
  proposals: Proposal[];
};

export type ArticleResult = { status: 'ok'; article: Article } | { status: 'missing'; title: string } | { status: 'error'; title: string; message: string };

const baselineImporter = 'baseline-import';

const hoursAfter = (iso: string, hours: number) => new Date(Date.parse(iso) + hours * 3_600_000).toISOString();

async function baselineRevision(baseline: BaselineSnapshot): Promise<Revision> {
  const record = baselineRecord(baseline);
  return { ...record, cid: await cidOf(record), parentCid: null };
}

async function buildArticle(baseline: BaselineSnapshot, curated: CuratedArticle | undefined, live: boolean): Promise<Article> {
  const root = await baselineRevision(baseline);
  const sourceId = live ? await cidOf({ wiki: 'en.wikipedia.org', title: baseline.title, revision: baseline.wikipediaRevision }) : undefined;
  const baselineVersion: Version = {
    cid: root.cid,
    sourceId,
    body: root.body,
    blocks: baseline.reading?.blocks ?? parseBlocks(root.body),
    groups: ['baseline'],
    acceptances: [{ group: 'baseline', acceptedBy: baselineImporter, acceptedAt: `${baseline.snapshotAt}T00:00:00Z` }],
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
    defaults.unshift({ cid, sourceId: guideSource, body, blocks, groups: ['guides'], acceptances: [], history: [revision, root] });
  }
  if (!curated) return { title: baseline.title, baseline, live, versions: defaults, proposals: [] };

  // Revisions are listed parents first, so each parent is built before its children.
  const revisions = new Map<string, { revision: Revision; history: Revision[] }>([['baseline', { revision: root, history: [root] }]]);
  for (const spec of curated.revisions) {
    const parent = revisions.get(spec.parent);
    if (!parent) throw new Error(`Revision ${spec.id} names unknown parent ${spec.parent}`);
    const record = {
      title: baseline.title,
      body: applyEdits(parent.revision.body, spec.edits),
      parent: parent.revision.cid,
      author: spec.author,
      summary: spec.summary,
      createdAt: hoursAfter(baseline.wikipediaTimestamp, spec.hoursAfterBaseline),
    };
    const revision: Revision = { ...record, cid: await cidOf(record), parentCid: parent.revision.cid };
    revisions.set(spec.id, { revision, history: [revision, ...parent.history] });
  }

  const versions = new Map<string, Version>();
  for (const entry of curated.index) {
    const built = revisions.get(entry.revision);
    if (!built) throw new Error(`${entry.group} points at unknown revision ${entry.revision}`);
    const { revision, history } = built;
    const acceptance: Acceptance = {
      group: entry.group,
      acceptedBy: entry.acceptedBy,
      acceptedAt: hoursAfter(baseline.wikipediaTimestamp, entry.acceptedHoursAfterBaseline),
      adoptedFrom: entry.adoptedFrom,
    };
    const existing = versions.get(revision.cid);
    if (existing) {
      existing.groups.push(entry.group);
      existing.acceptances.push(acceptance);
    } else {
      versions.set(revision.cid, {
        cid: revision.cid,
        body: revision.body,
        blocks: parseBlocks(revision.body),
        groups: [entry.group],
        acceptances: [acceptance],
        history,
      });
    }
  }

  const proposals: Proposal[] = [];
  for (const { parent, edits, hoursAfterBaseline, ...spec } of curated.proposals) {
    const parentRevision = revisions.get(parent)?.revision;
    if (!parentRevision) throw new Error(`Proposal "${spec.summary}" names unknown parent ${parent}`);
    const createdAt = hoursAfter(baseline.wikipediaTimestamp, hoursAfterBaseline);
    const record = {
      title: baseline.title,
      body: applyEdits(parentRevision.body, edits),
      parent: parentRevision.cid,
      author: spec.author,
      summary: spec.summary,
      createdAt,
    };
    proposals.push({ ...spec, createdAt, body: record.body, cid: await cidOf(record), parentCid: parentRevision.cid });
  }

  return { title: baseline.title, baseline, live, versions: [...versions.values(), ...defaults], proposals };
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
  const curated = !full && Object.hasOwn(curatedArticles, title) && curatedArticles[title];
  if (curated) return { status: 'ok', article: await buildArticle(curated.baseline, curated, false) };
  try {
    const baseline = await fetchBaseline(title, revision);
    if (!baseline) return { status: 'missing', title };
    // A redirect such as "Shakespeare authorship" lands on a curated title.
    const redirected = !full && Object.hasOwn(curatedArticles, baseline.title) && curatedArticles[baseline.title];
    if (redirected) return { status: 'ok', article: await buildArticle(redirected.baseline, redirected, false) };
    return { status: 'ok', article: await buildArticle(baseline, undefined, true) };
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
