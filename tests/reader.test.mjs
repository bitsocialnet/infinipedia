import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { openSite } from './browser.mjs';

const tea = (lead) => `<div class="mw-parser-output">
  <table class="infobox"><tr><td><a href="/wiki/File:Logo.svg"><img src="//upload.wikimedia.org/wikipedia/en/logo.png"></a><div class="infobox-caption">Former logo</div></td></tr>
    <tr><td><a href="/wiki/File:Leaves.jpg"><img src="//upload.wikimedia.org/wikipedia/commons/leaves.jpg"></a><div class="infobox-caption">Tea leaves</div></td></tr><tr><th>Type</th><td>Drink</td></tr></table>
  <p style="margin:0"><b>Tea</b> is ${lead}.<img src="https://example.org/unused.jpg"></p>
  <div class="mw-heading"><h2 id="Preparation">Preparation</h2></div>
  <p>Steep leaves in <a href="/wiki/Water">water</a>.<sup class="reference"><a href="#cite_note-1"><span>[</span>1<span>]</span></a></sup></p>
  <p>It can also be served cold.</p>
  <p>Root <span class="mwe-math-element"><span class="mwe-math-mathml-inline mwe-math-mathml-a11y"><math><semantics><msqrt><mn>9</mn></msqrt><annotation encoding="application/x-tex">sqrtTeX</annotation></semantics></math></span><img class="mwe-math-fallback-image-inline" alt="sqrtTeX"></span> and <span class="mwe-math-element"><img class="mwe-math-fallback-image-inline" alt="y"></span>.</p>
  <p>The ratio is <math class="mwe-math-element"><mfrac><msup><mi>x</mi><mn>2</mn></msup><mn>4</mn></mfrac></math>.</p>
  <p>Use the identity <math><mrow>${'<mi>x</mi><mo>+</mo>'.repeat(24)}<mn>1</mn></mrow></math> here.</p>
  <table class="wikitable"><caption>Tea types</caption><tr><th colspan="2">Name</th></tr>
    <tr><td rowspan="2">Green<sup><a href="#cite_note-1">[1]</a></sup></td><td>One</td></tr><tr><td>Two</td></tr></table>
  <h2 id="References">References</h2>
  <ol class="references"><li id="cite_note-1"><span class="reference-text"><cite><a href="https://example.org/tea">A guide to tea</a></cite>.</span></li></ol>
  <script>window.testSideEffect = true</script>
  <style>body{display:none}</style>
  <p>More <a href="javascript:void(0)">books</a>.</p></div>`;

test('a reader can edit an arbitrary passage and another reader can continue from the shared link', async (t) => {
  const { origin, browser } = await openSite(t);
  const pageErrors = [];
  const unexpectedRequests = [];
  let revision = 42;
  const loaded = [];
  async function reader() {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(5000);
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.addInitScript(() => {
      window.violations = [];
      document.addEventListener('securitypolicyviolation', (event) => window.violations.push(event.violatedDirective));
    });
    await page.route('https://example.org/**', (route) => {
      unexpectedRequests.push(route.request().url());
      return route.abort();
    });
    await page.route('https://en.wikipedia.org/**', async (route) => {
      const params = new URL(route.request().url()).searchParams;
      if (params.get('action') === 'opensearch') return route.fulfill({ json: ['Te', ['Tea']] });
      const revid = Number(params.get('oldid')) || revision;
      loaded.push(revid);
      if (params.get('page') === 'Water') return route.fulfill({ json: { parse: { title: 'Water', revid: 9, text: '<p>Water is a substance.</p>' } } });
      return route.fulfill({ json: { parse: { title: 'Tea', revid, text: tea(revid === 42 ? 'a drink' : 'a different drink') } } });
    });
    return page;
  }
  const a = await reader();
  await a.goto(origin);
  await a.getByRole('combobox').fill('https://en.wikipedia.org/wiki/Tea');
  await a.getByRole('combobox').press('Enter');
  await a.getByRole('heading', { name: 'Tea', exact: true }).waitFor();
  await a.getByRole('link', { name: 'English Wikipedia', exact: true }).waitFor();
  await a.getByRole('link', { name: 'Wikipedia revision 42', exact: true }).waitFor();
  await a.getByRole('link', { name: 'water', exact: true }).waitFor();
  assert.equal(await a.locator('a[href^="javascript:"]').count(), 0);
  assert.equal(await a.evaluate(() => window.testSideEffect), undefined);
  assert.deepEqual(await a.evaluate(() => window.violations), []);
  assert.deepEqual(unexpectedRequests, []);
  await a.locator('figure').getByText('Tea leaves').waitFor();
  assert.equal(await a.getByText('Former logo').count(), 0, 'A picture keeps its own caption');
  assert.equal(await a.locator('.citation:visible').count(), 1);
  await a.getByRole('button', { name: 'Reference 1', exact: true }).click();
  assert.equal(await a.getByRole('link', { name: 'A guide to tea' }).getAttribute('href'), 'https://example.org/tea');
  await a.getByRole('button', { name: 'Close reference' }).click();
  await a.locator('math mfrac msup').waitFor();
  assert.equal(await a.locator('math msqrt').count(), 1);
  assert.equal(await a.getByText(/sqrtTeX/).count(), 0);
  await t.test('long inline formulas scroll within the paragraph on a phone', async () => {
    const widths = await a
      .locator('.formula')
      .last()
      .evaluate((formula) => [document.documentElement.scrollWidth, formula.clientWidth, formula.scrollWidth]);
    assert.equal(widths[0], 390);
    assert.ok(widths[1] > 0 && widths[1] < widths[2]);
  });
  await a.getByText('Tea types · 3 rows').click();
  assert.equal(await a.locator('table th').getAttribute('colspan'), '2');
  assert.equal(await a.locator('table td').first().getAttribute('rowspan'), '2');
  await a.locator('table').getByRole('button', { name: 'Reference 1' }).click();
  await a.locator('table').getByRole('link', { name: 'A guide to tea' }).waitFor();
  await a.getByRole('button', { name: 'Close reference' }).click();
  await a.getByText('1 reference', { exact: true }).click();
  await a.getByRole('link', { name: 'A guide to tea' }).waitFor();
  await a.getByRole('button', { name: 'Write a version', exact: true }).click();
  await a.getByRole('button', { name: 'The ratio is (x^(2))/(4).' }).waitFor();
  await a.getByRole('button', { name: 'Root √(9) and y.', exact: true }).waitFor();
  await a.getByRole('button', { name: /Steep leaves in water/ }).click();
  assert.equal(await a.getByLabel('Your wording').inputValue(), 'Steep leaves in water.');
  await t.test('the editor fits a phone and keyboard users can return to their paragraph', async () => {
    assert.equal(await a.evaluate(() => document.activeElement.id), 'new-wording');
    await a.getByLabel('Your wording').fill('Steep in hot water.');
    await a.evaluate(() => document.fonts.ready);
    const visible = await a.evaluate(() => {
      const dialog = document.querySelector('dialog');
      return dialog.querySelector('.sign-actions').getBoundingClientRect().bottom <= dialog.getBoundingClientRect().bottom;
    });
    assert.equal(visible, true);
    await a.getByText('Preview changes', { exact: true }).click();
    await a.locator('.edit-preview ins').first().waitFor();
    await a.keyboard.press('Escape');
    await a.locator('dialog').waitFor({ state: 'detached' });
    assert.equal(await a.evaluate(() => document.activeElement.textContent), 'Steep leaves in water.');
    await a.keyboard.press('Enter');
    await a.getByLabel('Your wording').waitFor();
  });
  const edit = async (page, author, wording) => {
    await page.getByLabel('Your wording').fill(wording);
    await page.getByLabel('Why change it?').fill('Give more detail.');
    await page.getByLabel('Source URL').fill('https://example.org/tea');
    await page.getByLabel('Did AI write any of this?').selectOption('checked');
    await page.getByLabel('Display name').fill(author);
    await page.getByRole('button', { name: 'Sign and create link' }).click();
    await page.locator('.version-page > div > .fork-wording').filter({ hasText: wording }).waitFor();
    await page.getByRole('button', { name: 'Copy link', exact: true }).waitFor();
    assert.match(page.url(), /#\/v\//);
    return page.url();
  };
  const link = await edit(a, 'Tara', 'Steep leaves in hot water.');
  assert.equal(await a.locator('.fork-byline strong').innerText(), 'Tara');
  await a.getByText('The writer says AI helped and that they checked it against the source.').waitFor();
  await a.getByRole('link', { name: 'Wikipedia revision 42', exact: true }).waitFor();
  await t.test('a downloaded version opens in a separate browser and is verified before saving', async () => {
    const received = await reader();
    const download = a.waitForEvent('download');
    await a.getByRole('link', { name: 'Download version file' }).click();
    const file = await download;
    const path = await file.path();
    const version = link.split('/').at(-1);
    assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), { version });
    const open = async () => {
      await received.goto(origin + '#/library');
      await received.getByText('Open a signed file').click();
      return received.getByLabel('Version or issue file');
    };
    const input = await open();
    for (const invalid of [{ url: link }, { version, issue: version }, { version: '../wiki/Pluto' }, { version: 'x'.repeat(33000) }]) {
      await input.setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(invalid)) });
      await received.getByRole('alert').waitFor();
      assert.equal(received.url(), origin + '#/library');
    }
    await input.setInputFiles(path);
    await received.waitForURL(link);
    await received.getByText('Original passage confirmed', { exact: false }).waitFor();
    await received.getByRole('button', { name: 'Save to library' }).waitFor();
    const tampered = { version: version.slice(0, -7) };
    await (await open()).setInputFiles({ name: 'wrong.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(tampered)) });
    await received.getByRole('heading', { name: 'This link could not be verified' }).waitFor();
    await received.close();
  });
  await a.getByRole('link', { name: 'Library', exact: true }).click();
  await a.reload();
  await a.getByRole('link', { name: /Tea/ }).first().click();
  await a.waitForURL(link);
  revision = 43;
  const b = await reader();
  await b.goto(link);
  await b.getByText('Steep leaves in hot water.', { exact: true }).first().waitFor();
  await b.getByText(/Original passage confirmed/).waitFor();
  assert.equal(loaded.at(-1), 42);
  await b.getByText('Read in context', { exact: true }).click();
  await b.getByText('Tea is a drink.', { exact: true }).waitFor();
  await b.getByRole('button', { name: 'Build on this version' }).click();
  assert.equal(await b.getByLabel('Your wording').inputValue(), 'Steep leaves in hot water.');
  const next = await edit(b, 'Lee', 'Steep tea leaves in hot water.');
  assert.notEqual(next, link);
  const c = await reader();
  await c.route('https://en.wikipedia.org/**', (route) => route.abort());
  await c.goto(next);
  await c.getByText('Steep tea leaves in hot water.', { exact: true }).first().waitFor();
  await c.getByText(/Could not confirm the original/).waitFor();
  await c.getByText(/Earlier versions/).click();
  await c.getByText('Steep leaves in hot water.', { exact: true }).first().waitFor();
  await c.goto(next.slice(0, -5));
  await c.getByRole('heading', { name: 'This link could not be verified' }).waitFor();
  assert.equal(await c.locator('.fork-source').count(), 0);
  await t.test('when storage stalls, signing with a separate identity requires an explicit choice', async () => {
    const ephemeral = await reader();
    await ephemeral.clock.install();
    await ephemeral.addInitScript(() => {
      // Simulate a browser whose key store never finishes cloning CryptoKey objects.
      window.Worker = class {
        postMessage() {}
        terminate() {}
      };
    });
    await ephemeral.goto(link);
    await ephemeral.getByRole('button', { name: 'Build on this version' }).click();
    await ephemeral.getByLabel('Your wording').fill('Tea leaves can be steeped in water.');
    await ephemeral.getByLabel('Source URL').fill('https://example.org/tea');
    await ephemeral.getByLabel('Why change it?').fill('Clarify the subject.');
    await ephemeral.getByLabel('Did AI write any of this?').selectOption('none');
    await ephemeral.getByLabel('Display name').fill('Sam');
    await ephemeral.getByRole('button', { name: 'Sign and create link' }).click();
    await ephemeral.getByText('Signing…', { exact: true }).waitFor();
    await ephemeral.clock.fastForward(5100);
    await ephemeral.getByRole('button', { name: 'Sign for this tab' }).waitFor({ timeout: 10000 });
    assert.equal(ephemeral.url(), link);
    await ephemeral.getByRole('button', { name: 'Sign for this tab' }).click();
    await ephemeral.getByText(/Signed with a temporary key/).waitFor();
    assert.notEqual(ephemeral.url(), link);
    await ephemeral.close();
  });
  await t.test('a live article can be reached from a pinned excerpt and internal links use the local reader', async () => {
    await a.goto(origin + '#/wiki/Pluto');
    await a.getByText('The Wikipedia baseline', { exact: true }).waitFor();
    await a.getByRole('link', { name: 'Read full Wikipedia article' }).click();
    await a.getByRole('link', { name: 'water', exact: true }).click();
    await a.getByText('Water is a substance.').waitFor();
    assert.match(a.url(), /#\/wiki\/Water/);
  });
  await t.test('pasting a section scrolls to it on the first and subsequent visits', async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(5000);
    const filler = '<p>A paragraph long enough to fill the reader.</p>'.repeat(20);
    await page.route('https://en.wikipedia.org/**', (route) =>
      route.fulfill({ json: { parse: { title: 'Tea', revid: 44, text: filler + '<h2 id="Tea_culture">Tea culture</h2>' + filler } } }),
    );
    for (const attempt of ['first', 'cached']) {
      await page.goto(origin + '#/wiki/Pluto');
      await page.getByText('The Wikipedia baseline', { exact: true }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const input = page.getByRole('combobox', { name: 'Look up any article' });
      await input.fill('https://en.wikipedia.org/wiki/Tea#Tea_culture');
      await input.press('Enter');
      const target = page.locator('#passage-20:focus');
      await target.waitFor();
      const top = await target.evaluate((el) => el.getBoundingClientRect().top);
      assert.ok(top >= 0 && top < 100, attempt + ' visit left the target at ' + top);
    }
    await page.close();
  });
  assert.deepEqual(pageErrors, []);
});
