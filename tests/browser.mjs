import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

export async function openSite(t) {
  const outDir = await mkdtemp(join(tmpdir(), 'infinipedia-reader-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  const config = { logLevel: 'error', build: { outDir } };
  await build(config);
  const deployment = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
  const common = deployment.headers.find((entry) => entry.source === '/(.*)');
  const headers = Object.fromEntries(common.headers.map(({ key, value }) => [key, value]));
  const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0, headers } });
  t.after(() => server.close());
  const origin = server.resolvedUrls.local[0];
  const browser = await chromium.launch();
  t.after(() => browser.close());
  return { origin, browser };
}
