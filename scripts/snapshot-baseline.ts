// Snapshots the Wikipedia excerpts Planetary Desk edits: the lead and the first few body paragraphs of each,
// as plain text, pinned to the revision the API returned. Every signed desk revision names its excerpt's CID as
// its parent, so a new snapshot needs a new signed desk index before it can ship.
//
// Usage: corepack yarn snapshot:baseline
import { mkdirSync, writeFileSync } from 'node:fs';

const titles = ['Pluto', 'Ceres (dwarf planet)', 'Eris (dwarf planet)'];
const bodyParagraphs = 4;
const outDir = new URL('../src/data/baseline/', import.meta.url);

type ApiPage = { title: string; extract: string; revisions: { revid: number; timestamp: string }[] };

const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

mkdirSync(outDir, { recursive: true });

for (const title of titles) {
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    prop: 'extracts|revisions',
    explaintext: '1',
    exsectionformat: 'wiki',
    rvprop: 'ids|timestamp',
    redirects: '1',
    titles: title,
  }).toString();

  const response = await fetch(url, { headers: { 'User-Agent': 'infinipedia-demo/0.0.1 (baseline snapshot script)' } });
  if (!response.ok) throw new Error(`${title}: HTTP ${response.status}`);
  const page = ((await response.json()) as { query: { pages: ApiPage[] } }).query.pages[0];
  if (!page?.extract || !page.revisions?.[0]) throw new Error(`${title}: no extract or revision in the response`);

  // One block per non-empty line: "== Heading ==" lines stay as they are, everything else is a paragraph.
  const lines = page.extract
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const firstHeading = lines.findIndex((line) => line.startsWith('=='));
  const kept = lines.slice(0, firstHeading);
  let paragraphs = 0;
  for (const line of lines.slice(firstHeading)) {
    if (paragraphs === bodyParagraphs) break;
    kept.push(line);
    if (!line.startsWith('==')) paragraphs += 1;
  }

  const revision = page.revisions[0];
  const snapshot = {
    title: page.title,
    wikipediaRevision: revision.revid,
    wikipediaTimestamp: revision.timestamp,
    snapshotAt: new Date().toISOString().slice(0, 10),
    text: kept.join('\n\n'),
  };
  const file = new URL(`${slugify(page.title)}.json`, outDir);
  writeFileSync(file, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`${page.title}: revision ${revision.revid}, ${kept.length} blocks -> ${file.pathname}`);
}
