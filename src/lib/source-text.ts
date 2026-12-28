// A citation names an exact phrase in its source. Readers jump straight to it with a text fragment, and
// scripts/check-sources.ts fetches the page to confirm the phrase is still there.
export type Source = { label: string; url: string; passage?: string };

const entities: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  ndash: '–',
  mdash: '—',
};

export function textOf(html: string) {
  return html
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/?(a|abbr|b|cite|code|em|i|mark|q|s|small|span|strong|sub|sup|u|wbr)\b[^>]*>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (whole, hex, decimal, name) => {
      const code = hex ? parseInt(hex, 16) : decimal ? Number(decimal) : 0;
      return code ? String.fromCodePoint(code) : (entities[String(name).toLowerCase()] ?? whole);
    });
}

// Typography varies between a page, its PDF and a copied quote. The words and their order may not.
export function foldText(text: string) {
  return text
    .normalize('NFKC')
    .replace(/[‘’‛ʼ]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/[‐‑‒–—−]/g, '-')
    .replace(/[\u00ad\u200b-\u200f\ufeff]/g, '')
    .replace(/-\s+(?=\p{Ll})/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export const containsPassage = (text: string, passage: string) => foldText(text).includes(foldText(passage));

// https://wicg.github.io/scroll-to-text-fragment/ A browser without support opens the page as usual.
export function sourceLink({ url, passage }: Source) {
  if (!passage || /\.pdf$/i.test(url)) return url;
  const text = encodeURIComponent(passage).replaceAll('-', '%2D');
  return url + (url.includes('#') ? '' : '#') + ':~:text=' + text;
}
