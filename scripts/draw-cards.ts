// Draws the link preview images in public/cards with Playwright's Chromium.
//
// Usage: corepack yarn cards
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { cardHash, cardMarkup } from './pages/cards.ts';
import { readerCard, sitePages } from './pages/index.ts';

const file = (path: string) => readFile(new URL('../' + path, import.meta.url));
const font = async (family: string, path: string) =>
  `@font-face{font-family:${family};font-weight:200 900;src:url(data:font/woff2;base64,${(await file('node_modules/@fontsource-variable/' + path)).toString('base64')})}`;
const styles = `
${await font('Garamond', 'eb-garamond/files/eb-garamond-latin-wght-normal.woff2')}
${await font('GaramondExt', 'eb-garamond/files/eb-garamond-latin-ext-wght-normal.woff2')}
${await font('Atkinson', 'atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2')}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1200px;height:630px;background:#fbf6ea;color:#141a26;font-family:Garamond,GaramondExt,serif}
main{height:630px;padding:54px 72px 60px;display:flex;flex-direction:column}
.mark{height:50px;width:234px;background:url(data:image/svg+xml;base64,${(await file('src/assets/logo.svg')).toString('base64')}) no-repeat left center/contain;color:transparent;margin-left:-5px}
h1{margin:auto 0;padding:10px 0;font-weight:500;font-size:98px;line-height:1.02;letter-spacing:-.03em;text-wrap:balance}
h1.long{font-size:80px}
ol{list-style:none;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:44px}
li{border-top:5px solid #1d3f9c;padding-top:18px;font-size:38px;line-height:1.14;font-weight:500;text-wrap:balance}
li small{display:block;margin-top:8px;font:500 24px/1.3 Atkinson,sans-serif;color:#454c5c}
.answer-1{border-color:#1d6472}
.answer-2{border-color:#88462e}
`;
const out = new URL('../public/cards/', import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const drawn: Record<string, string> = {};
for (const entry of [readerCard, ...sitePages()]) {
  if (drawn[entry.card.file]) continue;
  await page.setContent(`<!doctype html><style>${styles}</style>${cardMarkup(entry)}`);
  await page.evaluate('document.fonts.ready.then(() => undefined)');
  const overflow = await page.evaluate<boolean>("document.querySelector('main').scrollHeight > 630");
  if (overflow) throw new Error(entry.card.file + ' does not fit its preview image.');
  await page.screenshot({ path: new URL(entry.card.file + '.png', out).pathname });
  drawn[entry.card.file] = cardHash(entry);
}
await browser.close();
await writeFile(new URL('../src/data/cards.json', import.meta.url), JSON.stringify(drawn, null, 2) + '\n');
console.log(Object.keys(drawn).length + ' preview images drawn.');
