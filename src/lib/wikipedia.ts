import type { BaselineSnapshot } from '../data/articles';
import { extractReading } from './reader';

const api = 'https://en.wikipedia.org/w/api.php';

export function apiUrl(params: Record<string, string>) {
  const url = new URL(api);
  url.search = new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params }).toString();
  return url;
}

export function wikipediaTitle(input: string) {
  if (!/^https?:\/\//i.test(input)) return input;
  try {
    const url = new URL(input);
    if (!['en.wikipedia.org', 'en.m.wikipedia.org'].includes(url.hostname)) return '';
    const title = url.pathname.startsWith('/wiki/') ? decodeURIComponent(url.pathname.slice(6)) : url.searchParams.get('title');
    return title?.replaceAll('_', ' ').trim() ?? '';
  } catch {
    return '';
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
