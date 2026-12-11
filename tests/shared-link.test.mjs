import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

test('a previously shared Pluto link opens and verifies in a fresh browser', async (t) => {
  // Captured from the signing UI at 54727c2. Keep this link fixed to catch snapshot, CID, routing and signature regressions.
  const hash = (await readFile(new URL('./fixtures/pluto-fork-v1.txt', import.meta.url), 'utf8')).trim();
  const outDir = await mkdtemp(join(tmpdir(), 'infinipedia-link-test-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  const config = { logLevel: 'error', build: { outDir } };
  await build(config);
  const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(new URL(hash, server.resolvedUrls.local[0]).href);

  await page.getByText('Verified signature · Pluto fixture', { exact: true }).waitFor({ timeout: 5000 });
  assert.equal(await page.locator('.fork-wording').textContent(), 'The IAU classified Pluto as a dwarf planet in 2006.');
  assert.equal(await page.locator('.fork-source a').getAttribute('href'), 'https://www.iau.org/IAU/Iau/News/PR2006/iau-2006-general-assembly-resolution-votes.aspx');
});
