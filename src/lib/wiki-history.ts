import { apiUrl, wikipediaRevisionUrl } from './wikipedia';
import { detached } from './reader';

export const wikiPage = (title: string) => 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'));
export const fullHistory = (title: string) => 'https://en.wikipedia.org/w/index.php?title=' + encodeURIComponent(title) + '&action=history';
export const wikiDiff = (from: number, to: number) => wikipediaRevisionUrl(from) + '&diff=' + to;
export type Edit = { revid: number; parentid: number; timestamp: string; comment?: string; parsedcomment?: string; tags?: string[]; minor?: boolean };
export type Topic = { name: string; url: string };
type Info = { title: string; lastrevid?: number; revisions?: Edit[] };
type Response = {
  query?: { pages: Info[] };
  parse?: { revid: number; sections: { toclevel: number; line: string; anchor: string }[] };
  error?: { code?: string };
};

async function query(params: Record<string, string>, signal: AbortSignal): Promise<Response> {
  const response = await fetch(apiUrl(params), { signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]), credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('Could not load article activity.');
  return response.json();
}

export async function recentEdits(title: string, signal: AbortSignal, start?: string): Promise<Edit[]> {
  const params: Record<string, string> = {
    action: 'query',
    prop: 'revisions',
    titles: title,
    rvprop: 'ids|timestamp|parsedcomment|flags|tags',
    rvlimit: start ? '1' : '10',
  };
  if (start) params.rvstart = start;
  const { query: result } = await query(params, signal);
  if (!result) throw new Error('No revisions returned.');
  return (
    result.pages[0]?.revisions?.filter(
      (edit) => Number.isSafeInteger(edit.revid) && edit.revid > 0 && Number.isSafeInteger(edit.parentid) && Number.isFinite(Date.parse(edit.timestamp)),
    ) ?? []
  ).map((edit) => ({ ...edit, comment: edit.parsedcomment ? detached(edit.parsedcomment).textContent.trim() : edit.comment }));
}

export async function talkTopics(title: string, signal: AbortSignal): Promise<Topic[]> {
  const { parse, error } = await query({ action: 'parse', page: 'Talk:' + title, prop: 'sections|revid', redirects: '1' }, signal);
  if (error?.code === 'missingtitle') return [];
  if (!parse || !Number.isSafeInteger(parse.revid)) throw new Error('Talk page unavailable.');
  return parse.sections
    .filter((section) => section.toclevel === 1 && section.anchor)
    .map((section) => ({
      name: detached(section.line).textContent.trim(),
      url: wikipediaRevisionUrl(parse.revid) + '#' + encodeURIComponent(section.anchor),
    }))
    .filter((topic) => topic.name);
}

// Only titles explicitly watched by the reader are checked. Keep requests small and sequential.
export async function currentRevisions(titles: string[], signal: AbortSignal) {
  const result = new Map<string, number>();
  const remaining = titles.slice();
  while (remaining.length) {
    const chunk = [remaining.shift()!];
    while (remaining.length && chunk.length < 30 && encodeURIComponent([...chunk, remaining[0]].join('|')).length < 3000) chunk.push(remaining.shift()!);
    const { query: info } = await query({ action: 'query', prop: 'info', titles: chunk.join('|') }, signal);
    if (!info) throw new Error('Article revisions unavailable.');
    for (const page of info.pages) {
      if (page.lastrevid && Number.isSafeInteger(page.lastrevid) && page.lastrevid > 0) result.set(page.title, page.lastrevid);
    }
  }
  return result;
}
