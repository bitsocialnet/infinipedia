import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { build, preview } from 'vite';

// Without Wikipedia, Pluto, Ceres, Eris and Llama open from the excerpts that ship with the app.
export const withoutWikipedia = (target) => target.route('https://en.wikipedia.org/**', (route) => route.abort());

export async function openSite(t, plugins = []) {
  const outDir = await mkdtemp(join(tmpdir(), 'infinipedia-reader-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  const config = { logLevel: 'error', build: { outDir }, plugins };
  await build(config);
  const deployment = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
  const deployedHeaders = {
    name: 'deployment-headers',
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url, 'http://localhost').pathname;
        for (const { source, headers } of deployment.headers) {
          if (!new RegExp('^' + source + '$').test(path)) continue;
          for (const { key, value } of headers) response.setHeader(key, value);
        }
        next();
      });
    },
  };
  const server = await preview({ ...config, plugins: [...plugins, deployedHeaders], preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const origin = server.resolvedUrls.local[0];
  const browser = await chromium.launch();
  t.after(() => browser.close());
  return { origin, browser };
}
