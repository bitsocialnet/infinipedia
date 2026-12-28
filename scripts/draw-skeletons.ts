// Measures the loading skeletons in src/components/skeleton.tsx at each width where the layout changes.
//
// Usage: corepack yarn skeletons
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';

type Bone = { x: number; y: number; w: number; h: number; r: number | string; c?: boolean };
type Boneyard = { __BONEYARD_SNAPSHOT(element: unknown, name: string): { width: number; height: number; bones: Bone[] } };

// Below 821 the contents move above the text. From 1013 the facts sit beside it. 1360 is the widest frame.
const widths = [320, 560, 821, 1013, 1360];
const file = new URL('../src/data/skeletons.json', import.meta.url);
const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const browser = await chromium.launch();
const drawn: Record<string, { breakpoints: Record<number, object> }> = {};
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(10_000);
  await page.addInitScript('window.__BONEYARD_BUILD = true');
  // An article that never arrives keeps its skeleton on the page.
  await page.route('https://en.wikipedia.org/**', () => {});
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, name] of [
      ['#/wiki/Tea', 'contents'],
      ['#/wiki/Tea', 'article'],
      ['#/wiki/Tea/history', 'list'],
    ]) {
      await page.goto('about:blank');
      await page.goto(server.resolvedUrls!.local[0] + path);
      const target = page.locator(`[data-boneyard=${name}] > div`);
      await target.waitFor();
      await page.evaluate('document.fonts.ready.then(() => undefined)');
      const { bones, height, width: measured } = await target.evaluate((element, name) => (globalThis as unknown as Boneyard).__BONEYARD_SNAPSHOT(element, name), name);
      drawn[name] ??= { breakpoints: {} };
      drawn[name].breakpoints[width] = {
        width: measured,
        height,
        // Boneyard skips the ones that only frame others.
        bones: bones.filter(({ c }) => !c).map(({ x, y, w, h, r }) => [x, y, w, h, r]),
      };
    }
  }
} finally {
  await browser.close();
  await server.close();
}
await writeFile(file, JSON.stringify(drawn) + '\n');
console.log(Object.keys(drawn).length + ' skeletons measured at ' + widths.length + ' widths.');
