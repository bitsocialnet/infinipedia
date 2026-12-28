// Fetches every cited page and confirms that the exact phrase a guide relies on is still in it. This catches dead
// links, rewritten pages and misquotes. It cannot tell whether the phrase supports the claim: a person has to.
//
// Usage: corepack yarn check:sources [--write]   --write updates src/data/source-checks.json
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { citedSources } from '../src/data/cited-sources.ts';
import { containsPassage, textOf } from '../src/lib/source-text.ts';

const report = new URL('../src/data/source-checks.json', import.meta.url);
const run = promisify(execFile);
// Identify as a checker. A host that refuses one is reported as unreachable for a person to open, never worked around.
const headers = { 'User-Agent': 'Mozilla/5.0 (compatible; source-check/1.0)' };

async function pageText(url: string) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  if (!response.headers.get('content-type')?.includes('pdf')) {
    return textOf(await response.text());
  }
  const folder = await mkdtemp(join(tmpdir(), 'source-check-'));
  try {
    const file = join(folder, 'source.pdf');
    await writeFile(file, Buffer.from(await response.arrayBuffer()));
    // Poppler's pdftotext. Reading order matters for a two-column paper, so leave out -layout.
    return (await run('pdftotext', [file, '-'], { maxBuffer: 64 * 1024 * 1024 })).stdout;
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

const sources = citedSources();
const pages = new Map<string, Promise<string>>();
const load = (url: string) => {
  const page = pages.get(url) ?? pageText(url).catch(() => pageText(url));
  pages.set(url, page);
  return page;
};
const today = new Date().toISOString().slice(0, 10);
const previous: Record<string, string> = JSON.parse(await readFile(report, 'utf8').catch(() => '{}'));
const found: Record<string, string> = {};
const problems: string[] = [];
await Promise.all(
  sources.map(async ({ where, url, passage }) => {
    const key = url + ' ' + passage;
    try {
      const text = await load(url);
      if (containsPassage(text, passage)) found[key] = today;
      else if (text.trim().length < 400) throw new Error('no readable text, probably a browser check');
      else problems.push(`MISSING      ${where}: "${passage}" is not in ${url}`);
    } catch (error) {
      // The last confirmed date stays on the page. A reader sees how old it is.
      if (previous[key]) found[key] = previous[key];
      problems.push(`UNREACHABLE  ${where}: ${url} (${error instanceof Error ? error.message : String(error)})`);
    }
  }),
);
for (const problem of problems.sort()) console.log(problem);
console.log(
  `${sources.filter(({ url, passage }) => found[url + ' ' + passage] === today).length} of ${sources.length} passages found in ${pages.size} pages on ${today}.`,
);
if (process.argv.includes('--write')) await writeFile(report, JSON.stringify(Object.fromEntries(Object.entries(found).sort()), null, 2) + '\n');
if (problems.some((problem) => problem.startsWith('MISSING'))) process.exitCode = 1;
