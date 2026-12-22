import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

export async function openSite(t) {
  const outDir = await mkdtemp(join(tmpdir(), 'infinipedia-reader-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  const config = { logLevel: 'error', build: { outDir } };
  await build(config);
  const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const origin = server.resolvedUrls.local[0];
  const browser = await chromium.launch();
  t.after(() => browser.close());
  return { origin, browser };
}
