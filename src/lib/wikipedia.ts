import type { BaselineSnapshot } from '../data/articles';
import { extractReading } from './reader';

const api = 'https://en.wikipedia.org/w/api.php';

export function apiUrl(params: Record<string, string>) {
  const url = new URL(api);
  url.search = new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params }).toString();
  return url;
}

export function revisionId(input: string | null) {
  if (!input || !/^\d+$/.test(input)) return;
  const id = Number(input);
  if (Number.isSafeInteger(id) && id > 0) return id;
}

export function articleSource(params: URLSearchParams) {
  const source = new URLSearchParams();
  const revision = revisionId(params.get('oldid'));
  if (revision) source.set('oldid', String(revision));
  else if (params.get('full') === '1') source.set('full', '1');
  return source;
}

export function wikipediaSearch(input: string) {
  if (!/^https?:\/\//i.test(input)) return { title: input, query: '' };
  const invalid = { title: '', query: '' };
  try {
    const url = new URL(input);
    if (!['en.wikipedia.org', 'en.m.wikipedia.org'].includes(url.hostname)) return invalid;
    const oldid = revisionId(url.searchParams.get('oldid'));
    if (url.searchParams.has('oldid') && !oldid) return invalid;
    const fromURL = url.pathname.startsWith('/wiki/') ? decodeURIComponent(url.pathname.slice(6)) : url.searchParams.get('title');
    const title = fromURL?.replaceAll('_', ' ').trim() || (oldid ? 'Wikipedia revision ' + oldid : '');
    const params = new URLSearchParams();
    if (oldid) {
      params.set('oldid', String(oldid));
      params.set('v', 'baseline');
    } else params.set('full', '1');
    if (url.hash.length > 1) params.set('section', decodeURIComponent(url.hash.slice(1)).replaceAll(' ', '_'));
    return { title, query: '?' + params };
  } catch {
    return invalid;
  }
}

type ParseResponse = {
  parse?: { title: string; revid: number; text: string };
  error?: { code: string; info?: string };
};

// Only ask Wikipedia for rendered article data. A pinned read never silently falls back to today's page.
export async function fetchBaseline(title: string, oldid?: number): Promise<BaselineSnapshot | null> {
  const url = apiUrl({
    action: 'parse',
    ...(oldid ? { oldid: String(oldid) } : { page: title, redirects: '1' }),
    prop: 'text|revid',
    disableeditsection: '1',
    disablelimitreport: '1',
  });
  const response = await fetch(url, { signal: AbortSignal.timeout(20000), credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error(`Wikipedia answered HTTP ${response.status}`);
  const { parse, error } = (await response.json()) as ParseResponse;
  if (error && ['missingtitle', 'invalidtitle', 'nosuchrevid'].includes(error.code)) return null;
  if (!parse?.text || !parse.title || !Number.isSafeInteger(parse.revid) || parse.revid < 1 || (oldid && oldid !== parse.revid))
    throw new Error(error?.info || 'The requested revision was unavailable');
  const reading = extractReading(parse.text);
  if (!reading.blocks.length) throw new Error('This page has no readable text');
  const text = reading.blocks
    .map((block) => {
      if (block.kind === 'paragraph') return block.text;
      const marks = '='.repeat(block.level);
      return `${marks} ${block.text} ${marks}`;
    })
    .join('\n\n');
  return {
    title: parse.title,
    wikipediaRevision: parse.revid,
    // action=parse supplies the revision number, but no timestamp. Never substitute the reader's clock for the edit time.
    wikipediaTimestamp: '',
    snapshotAt: new Date().toISOString().slice(0, 10),
    text,
    reading,
  };
}

export async function searchTitles(query: string, signal?: AbortSignal): Promise<string[]> {
  const url = apiUrl({ action: 'opensearch', namespace: '0', limit: '8', search: query });
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Wikipedia answered HTTP ${response.status}`);
  const [, titles] = (await response.json()) as [string, string[]];
  return titles;
}

export const wikipediaRevisionUrl = (revision: number) => `https://en.wikipedia.org/w/index.php?oldid=${revision}`;
