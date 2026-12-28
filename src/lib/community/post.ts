import type { Passage } from '../passage.ts';
import { siteOrigin } from '../../site.ts';
import { pathForTitle, titleFromPath } from '../title.ts';

// A revision is an ordinary Bitsocial post. Any client can read the text. Infinipedia reads the signed version from its
// link, so the post never needs a private format, and the writer's own signature travels with it to every group.
// pkc-js refuses a publication over 40 KB. Leave room for its signature and author fields.
const maxContent = 36_000;
const link = /#\/v\/([A-Za-z0-9_-]{40,32000})(?![A-Za-z0-9_-])/g;

export function versionPost({ original, edits }: Passage, token: string) {
  const edit = edits.at(-1)!;
  const title = `${original.title}: ${edit.reason}`;
  const footer = `Source: ${edit.source}\n\nSee what changed and check the signature:\n${siteOrigin}/#/v/${token}`;
  const content = `${edit.wording}\n\n${footer}`;
  return {
    title: title.length > 280 ? title.slice(0, 279).trimEnd() + '…' : title,
    // A long passage is already inside the link.
    content: new TextEncoder().encode(content).length > maxContent ? footer : content,
  };
}

// The last link wins, because a writer may quote an earlier version above their own.
export const postToken = (content?: string) => (content ? [...content.matchAll(link)].at(-1)?.[1] : undefined);

// A discussion is an ordinary link post. Its link is the article, so any client can open it and we can find it again.
const articles = siteOrigin + '/#/wiki/';
export const articleLink = (title: string) => articles + pathForTitle(title);
export function linkedArticle(url?: string) {
  if (!url?.startsWith(articles)) return;
  try {
    return titleFromPath(decodeURIComponent(url.slice(articles.length).split(/[/?#]/)[0])) || undefined;
  } catch {
    return;
  }
}
