import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { openSite, withoutWikipedia } from './browser.mjs';
import { languages, languageTag } from '../src/lib/languages.ts';

const select = (page) => page.locator('.footer .language-select select');
async function choose(page, code) {
  await select(page).selectOption(code);
  await page.locator(`html[lang=${languageTag(code)}]`).waitFor();
}

test('language selection changes the interface in place and keeps shared links portable', async (t) => {
  const { browser, origin } = await openSite(t);
  const errors = [];
  async function reader(locale = 'en-US') {
    const page = await browser.newPage({ locale, viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(7000);
    page.on('pageerror', (error) => errors.push(error.message));
    return page;
  }

  await t.test('the language choice loads on demand, persists, and does not discard a draft', async () => {
    const page = await reader('it-IT');
    const requests = [];
    page.on('request', (req) => {
      if (req.url().includes('/translations/')) requests.push(new URL(req.url()).pathname);
    });
    const hash = (await readFile(new URL('./fixtures/pluto-fork-v1.txt', import.meta.url), 'utf8')).trim();
    await page.goto(new URL(hash, origin).href);
    await page.locator('html[lang=it] .fork-wording').waitFor();
    assert.equal(await page.locator('.fork-wording').innerText(), 'The IAU classified Pluto as a dwarf planet in 2006.');
    const signed = page.url();
    await choose(page, 'ja');
    assert.equal(page.url(), signed);
    assert.match(await page.locator('.fork-byline strong').innerText(), /Pluto fixture/);
    assert.deepEqual(requests, ['/translations/it/default.json', '/translations/ja/default.json']);
    await page.reload();
    await page.locator('html[lang=ja] .fork-wording').waitFor();
    await page.goto(origin + '#/settings');
    await page.locator('.provider-settings summary').first().click();
    const draft = 'https://an-unsaved.example';
    await page.locator('.provider-settings textarea').first().fill(draft);
    await choose(page, 'it');
    assert.equal(await page.locator('.provider-settings textarea').first().inputValue(), draft);
    await page.goto(origin + '#/discover');
    const it = await readFile(new URL('../public/translations/it/default.json', import.meta.url), 'utf8').then(JSON.parse);
    await page.getByRole('heading', { name: it.topic_Technology }).waitFor();
    await page.getByRole('link', { name: it.question_llama, exact: true }).click();
    assert.equal(await page.locator('.question > h1').innerText(), it.question_llama);
    assert.equal(await page.locator('.two-readings h2').first().innerText(), it.reading_llama_0);
    await page.close();
  });

  await t.test('an explicit language wins while the browser default is still downloading', async () => {
    const page = await reader('it-IT');
    const started = page.waitForRequest('**/translations/it/default.json');
    const release = Promise.withResolvers();
    await page.route('**/translations/it/default.json', async (route) => {
      await release.promise;
      await route.continue();
    });
    try {
      await page.goto(origin);
      await started;
      const cancelled = page.waitForEvent('requestfailed', (request) => request.url().endsWith('/translations/it/default.json'));
      await choose(page, 'en');
      await cancelled;
      assert.equal(await page.evaluate(() => localStorage.getItem('infinipedia.language')), 'en');
    } finally {
      release.resolve();
      await page.close();
    }
  });

  await t.test('a manual choice applies to the current visit even when storage is unavailable', async () => {
    const page = await reader();
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Storage disabled', 'SecurityError');
        },
      });
    });
    await page.goto(origin);
    await choose(page, 'es');
    await page.reload();
    await page.locator('html[lang=en] .footer .language-select').waitFor();
    await page.close();
  });

  await t.test('a failed or overtaken download leaves the chosen language and allows a retry', async () => {
    const page = await reader();
    await page.goto(origin);
    const french = '**/translations/fr/default.json';
    await page.route(french, (route) => route.abort());
    await select(page).selectOption('fr');
    await page.locator('.language-select').getByRole('alert').waitFor();
    assert.equal(await select(page).inputValue(), 'en');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal(await page.evaluate(() => localStorage.getItem('infinipedia.language')), null);
    await page.unroute(french);
    await choose(page, 'fr');
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    const german = '**/translations/de/default.json';
    await page.route(german, async (route) => {
      await gate;
      await route.continue();
    });
    await select(page).selectOption('de');
    await choose(page, 'es');
    release();
    assert.equal(await page.evaluate(() => localStorage.getItem('infinipedia.language')), 'es');
    await page.close();
  });

  await t.test('every language fits a phone, with translated navigation and article credits', async () => {
    const page = await reader();
    await page.goto(origin);
    for (const code of Object.keys(languages)) {
      await choose(page, code);
      const dictionary = JSON.parse(await readFile(new URL('../public/translations/' + code + '/default.json', import.meta.url), 'utf8'));
      assert.equal(await page.locator('.topbar-nav a').first().innerText(), dictionary.browse);
      assert.equal(await page.locator('.home h1').innerText(), dictionary.home_heading);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    }
    await withoutWikipedia(page);
    await page.goto(origin + '#/wiki/Pluto');
    await page.locator('.passage-text').first().waitFor();
    const text = await page.locator('.passage-text').first().innerText();
    await choose(page, 'de');
    assert.equal(await page.locator('.passage-text').first().innerText(), text);
    assert.ok((await page.locator('.attribution a').first().innerText()).includes('Wikipedia'));
    await page.close();
  });
  assert.deepEqual(errors, []);
});
