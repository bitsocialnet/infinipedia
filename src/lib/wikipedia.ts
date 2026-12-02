// Live Wikipedia reads, for titles no demo group has edited. The real baseline would be an IPFS import of
// the public dump; fetching the API keeps this demo to a static page.
import type { BaselineSnapshot } from '../data/articles';
import { normalizeExtract } from './blocks';

const api = 'https://en.wikipedia.org/w/api.php';

function apiUrl(params: Record<string, string>) {
  const url = new URL(api);
  // origin=* makes the API answer anonymous cross-origin requests.
  url.search = new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params }).toString();
  return url;
}

type ExtractResponse = {
  query?: { pages?: { title: string; missing?: boolean; invalid?: boolean; extract?: string; revisions?: { revid: number; timestamp: string }[] }[] };
};

export async function fetchBaseline(title: string, signal?: AbortSignal): Promise<BaselineSnapshot | null> {
  const response = await fetch(
    apiUrl({
      action: 'query',
      prop: 'extracts|revisions',
      explaintext: '1',
      exsectionformat: 'wiki',
      rvprop: 'ids|timestamp',
      redirects: '1',
      titles: title,
    }),
    { signal },
  );
  if (!response.ok) throw new Error(`Wikipedia answered HTTP ${response.status}`);
  const page = ((await response.json()) as ExtractResponse).query?.pages?.[0];
  const revision = page?.revisions?.[0];
  if (!page || page.missing || page.invalid || !page.extract || !revision) return null;
  return {
    title: page.title,
    wikipediaRevision: revision.revid,
    wikipediaTimestamp: revision.timestamp,
    snapshotAt: new Date().toISOString().slice(0, 10),
    text: normalizeExtract(page.extract),
  };
}

export async function searchTitles(query: string, signal?: AbortSignal): Promise<string[]> {
  const url = new URL(api);
  url.search = new URLSearchParams({ action: 'opensearch', format: 'json', origin: '*', namespace: '0', limit: '8', search: query }).toString();
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Wikipedia answered HTTP ${response.status}`);
  const [, titles] = (await response.json()) as [string, string[]];
  return titles;
}

export const wikipediaRevisionUrl = (revision: number) => `https://en.wikipedia.org/w/index.php?oldid=${revision}`;
