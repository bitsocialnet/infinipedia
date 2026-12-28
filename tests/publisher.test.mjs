import assert from 'node:assert/strict';
import test from 'node:test';
import { readIssue } from '../src/lib/issue.ts';
import { readPassage } from '../src/lib/passage.ts';
import { openSite } from './browser.mjs';

const feed = 'https://raw.githubusercontent.com/example/science/main/infinipedia.json';
const editionName = 'The Science Desk';
const wording = 'Tea is an infusion prepared from the leaves of Camellia sinensis.';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: true });
const fits = async (page) => {
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), page.viewportSize().width);
};
// Wikipedia changes the edited paragraph in this revision.
const rewritten = 50;
const tokenFrom = (url) => url.split('/').at(-1);

test('a writer and a separate reader share a collection, compare it and keep the newest update', async (t) => {
  const { origin, browser } = await openSite(t);
  const errors = [];
  let file,
    requests = 0,
    revision = 48;
  async function open(width = 390, render = (html) => html) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    page.setDefaultTimeout(5000);
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('https://en.wikipedia.org/**', (route) => {
      const query = new URL(route.request().url()).searchParams;
      const title = query.get('page') ?? 'Tea';
      const revid = Number(query.get('oldid')) || revision;
      const text =
        '<p>' +
        title +
        ' overview.</p><p>' +
        (revid === rewritten ? 'Rewritten' : 'Original') +
        ' second sentence.</p><h2 id="History">History</h2><p>More <a href="/wiki/Water">information</a>.</p>';
      return route.fulfill({ json: { parse: { title, revid, text: render(text) } } });
    });
    await page.route('https://raw.githubusercontent.com/**', (route) => {
      requests++;
      assert.equal(route.request().url(), feed);
      if (!file) return route.abort();
      return route.fulfill({ json: { issue: file }, headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    return page;
  }
  async function write(page, title, phrase, author) {
    await page.goto(origin + '#/wiki/' + title + '?v=baseline');
    await link(page, 'Edit').click();
    await page.locator('#passage-1 .choose-passage').click();
    await page.getByLabel('Your text').fill(phrase);
    await page.getByLabel('Why change it?').fill('Add information about ' + title + '.');
    await page.getByLabel('Link to a source').fill('https://example.org/reading');
    await page.getByLabel('Did AI write any of this?').selectOption('none');
    await page.getByLabel('Your name').fill(author);
    await button(page, 'Save and get a link').click();
    await page.locator('.version-page > div > .fork-wording').filter({ hasText: phrase }).waitFor();
    return page.url();
  }
  const writer = await open(1150);
  const tea = await write(writer, 'Tea', wording, 'Sam');
  await t.test('removing a selected version in another tab leaves the draft and its reviewed passage visible', async () => {
    const context = await browser.newContext();
    context.setDefaultTimeout(5000);
    await context.route('https://**', (route) => route.abort());
    const page = await context.newPage();
    const library = await context.newPage();
    try {
      await page.goto(tea);
      await button(page, 'Save').click();
      await link(page, 'Saved').first().click();
      await link(page, 'Publish your edits as a collection').click();
      await page.getByLabel('Name', { exact: true }).fill('A draft');
      await library.goto(origin + '#/library');
      library.once('dialog', (dialog) => dialog.accept());
      await button(library, 'Remove Tea').click();
      await library.getByText(/No edits yet/).waitFor();
      await page.getByText('Read it', { exact: true }).click({ timeout: 2000 });
      assert.equal(await page.locator('.pub-option details p').innerText(), wording);
      assert.equal(await page.getByLabel('Name', { exact: true }).inputValue(), 'A draft');
      assert(await page.locator('.pub-option input').isChecked());
    } finally {
      await context.close();
    }
  });
  await t.test('publishing in a second tab requires an explicit restart of the earlier draft', async () => {
    const context = await browser.newContext();
    context.setDefaultTimeout(5000);
    await context.route('https://**', (route) => route.abort());
    const page = await context.newPage();
    const peer = await context.newPage();
    try {
      await page.goto(tea);
      await button(page, 'Save').click();
      await link(page, 'Saved').first().click();
      await link(page, 'Publish your edits as a collection').click();
      await page.getByLabel('Name', { exact: true }).fill('Draft');
      await page.getByLabel('What is your point of view?').fill('Keep my changes.');
      await peer.goto(page.url());
      await peer.getByLabel('Name', { exact: true }).fill('Published');
      await peer.getByLabel('What is your point of view?').fill('A separate draft.');
      await button(peer, 'Publish and get a link').click();
      await peer.locator('.issue-meta').waitFor();
      const restart = button(page, 'Discard draft and reload');
      await restart.waitFor();
      assert.equal(await page.getByLabel('Name', { exact: true }).inputValue(), 'Draft');
      assert(await button(page, 'Publish and get a link').isDisabled());
      await restart.click();
      await restart.waitFor({ state: 'detached' });
      assert.equal(await page.getByLabel('Name', { exact: true }).inputValue(), 'Published');
      assert.equal(await page.getByLabel('What is your point of view?').inputValue(), 'A separate draft.');
    } finally {
      await context.close();
    }
  });
  await t.test('a temporary key cannot strand a publisher after a reload', async () => {
    const page = await open();
    await page.addInitScript(() => {
      window.Worker = class {
        postMessage() {
          this.onmessage({ data: { unavailable: true } });
        }
        terminate() {}
      };
    });
    await page.goto(tea);
    await button(page, 'Save').click();
    await link(page, 'Saved').first().click();
    await link(page, 'Publish your edits as a collection').click();
    await page.getByLabel('Name', { exact: true }).fill('A sample');
    await page.getByLabel('What is your point of view?').fill('An example.');
    await button(page, 'Publish and get a link').click();
    await page.getByText(/could not save your account/).waitFor();
    await button(page, 'Publish once').click();
    await page.locator('.issue-meta').waitFor();
    const sample = page.url();
    await page.goto(origin + '#/library');
    await page.reload();
    await link(page, 'Publish your edits as a collection').waitFor();
    assert.equal(await link(page, 'Publish an update').count(), 0, 'a lost key would leave the only publishing slot unusable');
    await page.goto(sample);
    await page.locator('.issue-meta').waitFor();
    await page.close();
  });
  await link(writer, 'Read it in the article').click();
  await writer.getByText('Point of view: Sam.').waitFor();
  await writer.getByText(wording, { exact: true }).waitFor();
  await link(writer, 'Saved').first().click();
  await link(writer, 'Publish your edits as a collection').click();
  await writer.getByLabel('Name', { exact: true }).fill(editionName);
  await writer.getByLabel('What is your point of view?').fill('A source for every change.');
  await writer.getByText('Automatic updates (optional)', { exact: true }).click();
  await writer.getByLabel('Update address', { exact: true }).fill(feed);
  await fits(writer);
  await button(writer, 'Publish and get a link').click();
  await writer.locator('.issue-meta').filter({ hasText: 'Update 1' }).waitFor();
  await fits(writer);
  const first = writer.url();
  assert.equal(await writer.getByLabel('Share this').inputValue(), first);
  const firstFile = JSON.parse(decodeURIComponent((await link(writer, 'Download the file').getAttribute('href')).split(',')[1]));
  assert.equal(firstFile.issue, tokenFrom(first));
  file = firstFile.issue;
  await t.test('a downloaded collection opens elsewhere without contacting its host', async () => {
    const page = await open(320);
    await page.goto(origin + '#/library');
    await page.getByText('Open a file').click();
    await fits(page);
    await page.getByLabel('Edit or collection file').setInputFiles({ name: 'file.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(firstFile)) });
    await page.waitForURL(first);
    await button(page, 'Add to my points of view').waitFor();
    await link(page, 'Download as a file').waitFor();
    assert.equal(requests, 0);
    await page.close();
  });
  const reader = await open(360);
  await reader.goto(first);
  await button(reader, 'Add to my points of view').waitFor();
  assert.equal(requests, 0, 'reading an issue alone does not contact its update address');
  await fits(reader);
  await button(reader, 'Add to my points of view').click();
  await link(reader, 'Added to your points of view').click();
  const mine = (name) => reader.locator('.view-choices li').filter({ hasText: name });
  await mine(editionName).getByText('Up to date').waitFor();
  assert.equal(requests, 1);
  await t.test('a live revision can re-render elsewhere but its selected paragraph must still match in place', async () => {
    for (const [render, matches] of [
      [(html) => html.replace('Tea overview.', 'Tea overview, updated 1 year ago.'), true],
      [(html) => html.replace('Original second sentence.', 'A different sentence.'), false],
      [(html) => '<p>New paragraph.</p>' + html, false],
    ]) {
      const page = await open(390, render);
      try {
        await page.goto(tea);
        await page.getByText(/This matches the text by|could not be loaded|does not match/).waitFor();
        assert.equal(await page.getByText(/This matches the text by/).count(), matches ? 1 : 0);
        await page.goto(first);
        await button(page, 'Add to my points of view').click();
        await link(page, 'Added to your points of view').waitFor();
        await page.goto(origin + '#/wiki/Tea');
        await button(page, '2 points of view').click();
        const entry = page.locator('.view-menu').getByRole('link', { name: new RegExp(editionName) });
        if (matches) await entry.click();
        else {
          // It still counts, and opens on its own page.
          await page.getByText('Written for an earlier Wikipedia text').waitFor();
          assert.equal(await entry.getAttribute('href'), '#/v/' + tokenFrom(tea));
        }
        if (matches) await page.getByText(`Point of view: ${editionName}.`).waitFor();
        assert.equal(await page.getByText(wording, { exact: true }).count(), matches ? 1 : 0);
      } finally {
        await page.close();
      }
    }
  });
  await fits(reader);
  await mine(editionName).getByRole('radio').check();
  await reader.goto(origin + '#/wiki/Tea');
  await reader.getByText(`Point of view: ${editionName}.`).waitFor();
  await reader.getByText(wording, { exact: true }).waitFor();
  await reader.getByText('Tea overview.', { exact: true }).waitFor();
  await link(reader, 'information').waitFor();
  assert.equal(await reader.locator('#passage-1 .selection-credit a').first().getAttribute('href'), 'https://example.org/reading');
  await link(reader, 'Compare').first().click();
  await button(reader, 'Copy link').waitFor();
  assert.match(await reader.locator('.compare-body .pair').innerText(), /Camellia sinensis/);
  await link(reader, 'History').click();
  await reader.getByRole('heading', { name: 'Changes by ' + editionName }).waitFor();
  await link(reader, 'Article').click();
  await link(reader, 'Edit').click();
  await reader.locator('#passage-1 .choose-passage').click();
  assert.equal(await reader.getByLabel('Your text').inputValue(), wording);
  await reader.getByLabel('Your text').fill('Tea is a beverage prepared from Camellia sinensis leaves.');
  await reader.getByLabel('Why change it?').fill('Simplify.');
  await reader.getByLabel('Link to a source').fill('https://example.org/tea');
  await reader.getByLabel('Did AI write any of this?').selectOption('checked');
  await reader.getByLabel('Your name').fill('Lee');
  await button(reader, 'Save and get a link').click();
  await reader.getByText(/Earlier edits/).waitFor();
  const reply = await readPassage(tokenFrom(reader.url()));
  assert.equal(reply.edits[0].signature, (await readPassage(tokenFrom(tea))).edits[0].signature);
  assert.equal(reply.edits.length, 2);

  const oxygen = 'Oxygen is a chemical element with atomic number 8.';
  await write(writer, 'Oxygen', oxygen, 'Sam');
  await link(writer, 'Saved').first().click();
  await link(writer, 'Publish an update').click();
  await writer.locator('.pub-option').filter({ hasText: 'Oxygen' }).getByRole('checkbox').check();
  await button(writer, 'Publish and get a link').click();
  await writer.locator('.issue-meta').filter({ hasText: 'Update 2' }).waitFor();
  const second = writer.url();
  file = tokenFrom(second);
  const release = await readIssue(file);
  assert.equal(release.selections.length, 2);
  assert.equal(release.index.earlier[0], (await readIssue(firstFile.issue)).cid);
  await reader.goto(origin + '#/groups');
  const latest = async () => {
    assert.equal(await mine(editionName).getByRole('link', { name: 'Open' }).getAttribute('href'), '#/edition/' + tokenFrom(second));
  };
  await mine(editionName).getByRole('button', { name: 'Check for updates' }).click();
  await mine(editionName).getByText('Updated', { exact: true }).waitFor();
  await latest();
  await reader.goto(origin + '#/wiki/Oxygen');
  await reader.getByText(oxygen, { exact: true }).waitFor();
  await reader.getByText('Oxygen overview.', { exact: true }).waitFor();

  await t.test('a collection added from a link waits in the menu of the articles it covers', async () => {
    const publisher = await open();
    const follower = await open();
    const lead = 'Pluto orbits the Sun.';
    await write(publisher, 'Pluto', lead, 'Robin');
    await link(publisher, 'Saved').first().click();
    await link(publisher, 'Publish your edits as a collection').click();
    await publisher.getByLabel('Name', { exact: true }).fill('Long reads');
    await publisher.getByLabel('What is your point of view?').fill('Full articles about planets.');
    await button(publisher, 'Publish and get a link').click();
    await publisher.locator('.issue-meta').waitFor();
    await follower.goto(publisher.url());
    await button(follower, 'Add to my points of view').click();
    await link(follower, 'Added to your points of view').waitFor();
    await follower.goto(origin + '#/wiki/Pluto');
    await follower.getByText('Pluto overview.', { exact: true }).waitFor();
    await follower.getByRole('button', { name: /points of view/ }).click();
    await follower
      .locator('.view-menu')
      .getByRole('link', { name: /^Long reads/ })
      .click();
    await follower.getByText(lead, { exact: true }).waitFor();
    await follower.close();
    await publisher.close();
  });

  await t.test('an older link, a bad file and an unavailable host keep the current update', async () => {
    await reader.goto(first);
    await link(reader, 'Open the one you saved').click();
    await reader.locator('.issue-meta').filter({ hasText: 'Update 2' }).waitFor();
    for (const bad of [firstFile.issue, tokenFrom(second).slice(0, -3), null]) {
      file = bad;
      await reader.goto(origin + '#/groups');
      await reader.reload();
      await mine(editionName)
        .getByText(/could not be loaded/)
        .waitFor();
      await latest();
    }
    await reader.goto(second.slice(0, -2));
    await reader.getByRole('heading', { name: 'This link does not work' }).waitFor();
  });

  await t.test('after Wikipedia changes, an edit stays in place only while its paragraph is unchanged, and says so', async () => {
    revision++;
    await reader.goto(origin + '#/wiki/Tea');
    await reader.reload();
    await reader.getByText(wording, { exact: true }).waitFor();
    await reader.getByText(/Written for an earlier Wikipedia text/).waitFor();
    assert.equal(await link(reader, 'What changed on Wikipedia').getAttribute('href'), '#/wiki/Tea/changes?from=48&to=49');

    revision = rewritten;
    await reader.reload();
    await reader.getByText('Rewritten second sentence.', { exact: true }).waitFor();
    assert.equal(await reader.getByText(wording, { exact: true }).count(), 0);
    await reader.getByRole('button', { name: /points of view/ }).click();
    await reader
      .locator('.view-menu')
      .getByRole('link', { name: new RegExp(editionName) })
      .click();
    await reader.getByText(/This matches the text by/).waitFor();
    await reader.locator('.version-page > div > .fork-wording').filter({ hasText: wording }).waitFor();
  });

  await link(reader, 'Points of view').click();
  reader.once('dialog', (dialog) => dialog.accept());
  await button(reader, 'Remove ' + editionName).click();
  await mine(editionName).waitFor({ state: 'detached' });
  await reader.goto(origin + '#/wiki/Tea');
  await reader.getByRole('button', { name: /points of view/ }).click();
  await reader.locator('.view-menu').getByRole('link', { name: /^Lee/ }).waitFor();
  assert.equal(await reader.locator('.view-menu').getByText(editionName).count(), 0);
  assert.deepEqual(errors, []);
});
