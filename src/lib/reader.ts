import { formula, linear, type Formula } from './formula';
import type { Block } from './blocks.ts';

// Only this small set of values crosses from the detached document into React.
export type Run = { text: string; formula?: Formula; href?: string; reference?: string; emphasis?: 'strong' | 'em' | 'sub' | 'sup' };
export type Figure = { file: string; caption: string; alt: string };
export type Table = { caption: string; rows: { heading: boolean; rowSpan: number; colSpan: number; runs: Run[] }[][] };
export type Reading = {
  blocks: Block[];
  lines: Run[][];
  sections: Map<string, number>;
  references: Map<string, Run[]>;
  referenceLists: Map<number, string[][]>;
  figures: Map<number, Figure[]>;
  tables: Map<number, Table[]>;
  // The box beside a Wikipedia opening. A row without a value is a heading.
  picture?: Figure;
  facts: [string, Run[]][];
};

export function detached(html: string) {
  // Parse in a separate inert document. Only extracted text and whitelisted data are rendered.
  return new DOMParser().parseFromString('<!doctype html><body>' + html, 'text/html').body;
}

export function webUrl(href: string) {
  if (!href) return;
  try {
    const url = new URL(href, 'https://en.wikipedia.org/wiki/');
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url;
  } catch {
    // The text of a malformed link is still useful.
  }
}

const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

function inline(element: Element) {
  const runs: Run[] = [];
  function visit(node: Node, style: Omit<Run, 'text'> = {}) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.textContent) runs.push({ ...style, text: node.textContent.replace(/\s+/g, ' ') });
      return;
    }
    if (!(node instanceof Element)) return;
    const tag = node.tagName;
    if (node.localName === 'math') {
      const math = formula(node);
      runs.push({ text: linear(math), formula: math });
      return;
    }
    if (tag === 'BR') runs.push({ text: ' ' });
    if (tag === 'IMG' && node.matches('.mwe-math-fallback-image-inline, .mwe-math-fallback-image-display')) {
      // MediaWiki can include both MathML and a TeX image fallback for the same formula.
      if (!node.closest('.mwe-math-element')?.querySelector('math')) runs.push({ text: node.getAttribute('alt') || '' });
      return;
    }
    if (tag === 'A') {
      const href = node.getAttribute('href') || '';
      if (href.startsWith('#cite_note')) {
        runs.push({ text: clean(node.textContent), reference: href.slice(1) });
        return;
      }
      if (href.startsWith('#') || webUrl(href)) style = { ...style, href };
    }
    if (tag === 'B' || tag === 'STRONG') style = { ...style, emphasis: 'strong' };
    if (tag === 'I' || tag === 'EM') style = { ...style, emphasis: 'em' };
    if (tag === 'SUB' || tag === 'SUP') style = { ...style, emphasis: tag === 'SUB' ? 'sub' : 'sup' };
    for (const child of node.childNodes) visit(child, style);
  }
  visit(element);
  return runs;
}

const plain = (runs: Run[]) => clean(runs.map((run) => (run.reference ? '' : run.text)).join(''));

function figure(element: Element): Figure | undefined {
  const img = element.querySelector('img[src*="/wikipedia/commons/"]');
  const file = img
    ?.closest('a')
    ?.getAttribute('href')
    ?.match(/^(?:\/wiki\/|\.\/)(File:[^?#]+)/)?.[1];
  if (!img || !file) return;
  try {
    // An infobox can hold several pictures. Only the caption in the same cell describes this one.
    const caption = (img.closest('td') ?? element).querySelector('figcaption, .infobox-caption, .thumbcaption');
    return { file: decodeURIComponent(file).replaceAll('_', ' '), alt: img.getAttribute('alt') || '', caption: clean(caption?.textContent || '') };
  } catch {
    return;
  }
}

function add<T>(map: Map<number, T[]>, index: number, item: T) {
  const previous = map.get(index);
  if (previous) previous.push(item);
  else map.set(index, [item]);
}

export function extractReading(html: string): Reading {
  const fragment = detached(html);
  const body = fragment.querySelector('.mw-parser-output') ?? fragment;
  body
    .querySelectorAll(
      'script, style, noscript, iframe, svg, form, .mw-editsection, .noprint, .navbox, .vertical-navbox, .metadata, .toc, #toc, .shortdescription, .mw-cite-backlink, [hidden]',
    )
    .forEach((el) => el.remove());
  const references = new Map<string, Run[]>();
  const referenceLists = new Map<number, string[][]>();
  const sections = new Map<string, number>();
  const figures = new Map<number, Figure[]>();
  const tables = new Map<number, Table[]>();
  const facts: Reading['facts'] = [];
  const blocks: Block[] = [];
  const lines: Run[][] = [];

  for (const ref of body.querySelectorAll('ol.references li[id]')) references.set(ref.id, inline(ref.querySelector('.reference-text') ?? ref));

  const box = body.querySelector('table.infobox');
  const picture = box ? figure(box) : undefined;
  if (box) {
    for (const row of box.querySelectorAll(':scope > tbody > tr')) {
      const heading = row.querySelector(':scope > th:not(.infobox-above)');
      const value = row.querySelector(':scope > td');
      if (!heading || !clean(heading.textContent)) continue;
      if (!value) facts.push([clean(heading.textContent), []]);
      else if (clean(value.textContent)) facts.push([clean(heading.textContent), inline(value)]);
    }
    // A heading needs rows of its own.
    for (let i = facts.length - 1; i >= 0; i--) if (!facts[i][1].length && !facts[i + 1]?.[1].length) facts.splice(i, 1);
  }

  for (const el of body.querySelectorAll('p, h2, h3, h4, h5, h6, li, dt, dd, figure, .thumb, table.wikitable, pre, ol.references')) {
    if (el.matches('ol.references')) {
      const ids = Array.from(el.querySelectorAll(':scope > li[id]'), (item) => item.id);
      if (ids.length) add(referenceLists, blocks.length, ids);
      continue;
    }
    if (el.parentElement?.closest('ol.references, .reflist, table, figure, .thumb, .sidebar, .gallery, .hatnote, blockquote p, .ambox, .mw-empty-elt')) continue;
    if (el.matches('figure, .thumb')) {
      const image = figure(el);
      if (image) add(figures, blocks.length, image);
      continue;
    }
    if (el.tagName === 'TABLE') {
      const table = el as HTMLTableElement;
      const rows = Array.from(table.rows, (row) =>
        Array.from(row.cells, (cell) => ({ heading: cell.tagName === 'TH', colSpan: cell.colSpan, rowSpan: cell.rowSpan, runs: inline(cell) })),
      );
      if (rows.length) add(tables, blocks.length, { caption: clean(table.caption?.textContent || ''), rows });
      continue;
    }
    if (el.parentElement?.closest('li, dt, dd') && !el.matches('li, dt, dd')) continue;
    const isHeading = /^H[2-6]$/.test(el.tagName);
    let runs: Run[];
    if (el.matches('li, dt, dd') && el.querySelector('ol, ul, dl')) {
      const copy = el.cloneNode(true) as Element;
      copy.querySelectorAll('ol, ul, dl').forEach((list) => list.remove());
      runs = inline(copy);
    } else runs = inline(el);
    const text = plain(runs);
    if (!text) continue;
    if (isHeading) {
      const id = el.id || el.querySelector('[id]')?.id || text.replaceAll(' ', '_');
      sections.set(id, blocks.length);
      blocks.push({ kind: 'heading', level: Math.min(4, Number(el.tagName[1])) as 2 | 3 | 4, text });
    } else {
      blocks.push({ kind: 'paragraph', text });
    }
    lines.push(runs);
  }
  return { blocks, lines, sections, references, referenceLists, figures, picture, facts, tables };
}
