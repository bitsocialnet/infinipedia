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

test('a publisher and a separate reader exchange issues, follow, compare and keep the newest verified issue', async (t) => {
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
      const text = '<p>' + title + ' overview.</p><p>' + (revid === rewritten ? 'Rewritten' : 'Original') + ' second sentence.</p><h2 id="History">History</h2><p>More <a href="/wiki/Water">information</a>.</p>';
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
  async function write(page, title, phrase, author, full = false) {
    await page.goto(origin + '#/wiki/' + title + '?v=baseline' + (full ? '&full=1' : ''));
    await button(page, 'Write a version').click();
    await page.locator('#passage-1 .choose-passage').click();
    await page.getByLabel('Your wording').fill(phrase);
    await page.getByLabel('Why change it?').fill('Add information about ' + title + '.');
    await page.getByLabel('Source URL').fill('https://example.org/reading');
    await page.getByLabel('Did AI write any of this?').selectOption('none');
    await page.getByLabel('Display name').fill(author);
    await button(page, 'Sign and create link').click();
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
      await button(page, 'Save to library').click();
      await link(page, 'Start an edition with this version').click();
      await page.getByLabel('Edition name').fill('A draft');
      await library.goto(origin + '#/library');
      library.once('dialog', (dialog) => dialog.accept());
      await button(library, 'Remove Tea from library').click();
      await library.locator('.saved-versions').waitFor({ state: 'detached' });
      await page.getByText('Review passage', { exact: true }).click({ timeout: 2000 });
      assert.equal(await page.locator('.pub-option details p').innerText(), wording);
      assert.equal(await page.getByLabel('Edition name').inputValue(), 'A draft');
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
      await button(page, 'Save to library').click();
      await link(page, 'Start an edition with this version').click();
      await page.getByLabel('Edition name').fill('Draft');
      await page.getByLabel('What guides your choices?').fill('Keep my changes.');
      await peer.goto(page.url());
      await peer.getByLabel('Edition name').fill('Published');
      await peer.getByLabel('What guides your choices?').fill('A separate draft.');
      await button(peer, 'Sign and create issue').click();
      await peer.locator('.issue-meta').waitFor();
      const restart = button(page, 'Discard draft and reload');
      await restart.waitFor();
      assert.equal(await page.getByLabel('Edition name').inputValue(), 'Draft');
      assert(await button(page, 'Sign and create issue').isDisabled());
      await restart.click();
      await restart.waitFor({ state: 'detached' });
      assert.equal(await page.getByLabel('Edition name').inputValue(), 'Published');
      assert.equal(await page.getByLabel('What guides your choices?').inputValue(), 'A separate draft.');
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
    await button(page, 'Save to library').click();
    await link(page, 'Start an edition with this version').click();
    await page.getByLabel('Edition name').fill('A sample');
    await page.getByLabel('What guides your choices?').fill('An example.');
    await button(page, 'Sign and create issue').click();
    await page.getByText(/cannot publish updates to a one-off issue/).waitFor();
    await button(page, 'Sign a one-off issue').click();
    await page.locator('.issue-meta').waitFor();
    const sample = page.url();
    await page.goto(origin + '#/library');
    await page.reload();
    await page.locator('.library-edition').waitFor();
    assert.equal(await link(page, 'Prepare next issue').count(), 0, 'a lost key would leave the only publishing slot unusable');
    await link(page, 'Create an edition').waitFor();
    await page.goto(sample);
    await page.locator('.issue-meta').waitFor();
    await page.close();
  });
  await link(writer, 'Open article').click();
  await writer.getByText('Saved in your library (1)').click();
  await link(writer, 'Sam · Add information about Tea.').click();
  await link(writer, 'Start an edition with this version').click();
  await writer.getByLabel('Edition name').fill(editionName);
  await writer.getByLabel('What guides your choices?').fill('A source for every change.');
  await writer.getByText('Automatic updates (optional)', { exact: true }).click();
  await writer.getByLabel('Update address', { exact: true }).fill(feed);
  await fits(writer);
  await button(writer, 'Sign and create issue').click();
  await writer.locator('.issue-meta').filter({ hasText: 'Issue 1' }).waitFor();
  await fits(writer);
  const first = writer.url();
  assert.equal(await writer.getByLabel('Share this issue').inputValue(), first);
  const firstFile = JSON.parse(decodeURIComponent((await link(writer, 'Download signed JSON').getAttribute('href')).split(',')[1]));
  assert.equal(firstFile.issue, tokenFrom(first));
  file = firstFile.issue;
  await t.test('a local issue file is portable and does not follow the publisher or contact its host', async () => {
    const page = await open(320);
    await page.goto(origin + '#/library');
    await page.getByText('Open a signed file').click();
    await fits(page);
    await page.getByLabel('Version or issue file').setInputFiles({ name: 'file.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(firstFile)) });
    await page.waitForURL(first);
    await button(page, 'Follow ' + editionName).waitFor();
    await link(page, 'Download issue file').waitFor();
    assert.equal(requests, 0);
    await page.close();
  });
  const reader = await open(360);
  await reader.goto(first);
  await button(reader, 'Follow ' + editionName).waitFor();
  assert.equal(requests, 0, 'reading an issue alone does not contact its update address');
  await fits(reader);
  await button(reader, 'Follow ' + editionName).click();
  await link(reader, 'Following · Manage in Groups').click();
  await reader.getByText(/latest issue at the update address/).waitFor();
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
        await page.getByText(/Original passage confirmed|Could not confirm the original/).waitFor();
        assert.equal(await page.getByText(/Original passage confirmed/).count(), matches ? 1 : 0);
        await page.goto(first);
        await button(page, 'Follow ' + editionName).click();
        await link(page, 'Following · Manage in Groups').waitFor();
        await page.goto(origin + '#/wiki/Tea');
        if (matches) await page.getByText('The version published by ' + editionName, { exact: true }).waitFor();
        else {
          await page.locator('.live-credit').waitFor();
          await page.getByText(/no longer matches the article/).waitFor();
          assert.equal(await link(page, 'Read the saved passage').getAttribute('href'), '#/v/' + tokenFrom(tea));
        }
        assert.equal(await page.getByText(wording, { exact: true }).count(), matches ? 1 : 0);
      } finally {
        await page.close();
      }
    }
  });
  await fits(reader);
  await reader.goto(origin + '#/wiki/Tea');
  await reader.getByText('The version published by ' + editionName, { exact: true }).waitFor();
  await reader.getByText(wording, { exact: true }).waitFor();
  await reader.getByText('Tea overview.', { exact: true }).waitFor();
  await link(reader, 'information').waitFor();
  assert.equal(await reader.locator('#passage-1 .selection-credit a').first().getAttribute('href'), 'https://example.org/reading');
  await link(reader, 'Compare versions').click();
  await button(reader, 'Copy signed version link').waitFor();
  assert.match(await reader.locator('.compare-change').innerText(), /Camellia sinensis/);
  await link(reader, 'History').click();
  await reader.getByRole('heading', { name: 'Signed passage history' }).waitFor();
  await link(reader, 'Read').click();
  await button(reader, 'Write a version').click();
  await reader.locator('#passage-1 .choose-passage').click();
  assert.equal(await reader.getByLabel('Your wording').inputValue(), wording);
  await reader.getByLabel('Your wording').fill('Tea is a beverage prepared from Camellia sinensis leaves.');
  await reader.getByLabel('Why change it?').fill('Simplify.');
  await reader.getByLabel('Source URL').fill('https://example.org/tea');
  await reader.getByLabel('Did AI write any of this?').selectOption('checked');
  await reader.getByLabel('Display name').fill('Lee');
  await button(reader, 'Sign and create link').click();
  await reader.getByText(/Earlier versions/).waitFor();
  const reply = await readPassage(tokenFrom(reader.url()));
  assert.equal(reply.edits[0].signature, (await readPassage(tokenFrom(tea))).edits[0].signature);
  assert.equal(reply.edits.length, 2);

  const oxygen = 'Oxygen is a chemical element with atomic number 8.';
  await write(writer, 'Oxygen', oxygen, 'Sam');
  await link(writer, 'Add to your next issue').click();
  await button(writer, 'Sign and create issue').click();
  await writer.locator('.issue-meta').filter({ hasText: 'Issue 2' }).waitFor();
  const second = writer.url();
  file = tokenFrom(second);
  const release = await readIssue(file);
  assert.equal(release.selections.length, 2);
  assert.equal(release.index.earlier[0], (await readIssue(firstFile.issue)).cid);
  await reader.goto(origin + '#/groups');
  await button(reader, 'Check for new issue').click();
  await reader.getByText('Updated to a new signed issue.').waitFor();
  await link(reader, 'Issue 2 · 2 articles').waitFor();
  await button(reader, 'Follow Infinipedia Guides').click();
  await reader.goto(origin + '#/wiki/Oxygen');
  await reader.getByText('The version published by Infinipedia Guides', { exact: true }).waitFor();
  await link(reader, 'Groups you follow').click();
  await button(reader, 'Move ' + editionName + ' up').click();
  await reader.goto(origin + '#/wiki/Oxygen');
  await reader.getByText(oxygen, { exact: true }).waitFor();
  await reader.getByText('Oxygen overview.', { exact: true }).waitFor();

  await t.test('a full-article edit on a pinned example takes priority without hiding the excerpt', async () => {
    const publisher = await open();
    const follower = await open();
    const lead = 'Pluto orbits the Sun.';
    await write(publisher, 'Pluto', lead, 'Robin', true);
    await link(publisher, 'Start an edition with this version').click();
    await publisher.getByLabel('Edition name').fill('Long reads');
    await publisher.getByLabel('What guides your choices?').fill('Full articles about planets.');
    await button(publisher, 'Sign and create issue').click();
    await publisher.locator('.issue-meta').waitFor();
    await follower.goto(publisher.url());
    await button(follower, 'Follow Long reads').click();
    await link(follower, 'Following · Manage in Groups').waitFor();
    await follower.goto(origin + '#/wiki/Pluto');
    await follower.getByText(lead, { exact: true }).waitFor();
    await link(follower, 'Compare edited versions').click();
    await follower.getByText('The Wikipedia baseline', { exact: true }).waitFor();
    await follower.close();
    await publisher.close();
  });

  await t.test('an older link, a bad file, and an unavailable publisher keep the current issue', async () => {
    await reader.goto(first);
    await link(reader, 'Open the issue saved in this browser').click();
    await reader.locator('.issue-meta').filter({ hasText: 'Issue 2' }).waitFor();
    for (const bad of [firstFile.issue, tokenFrom(second).slice(0, -3), null]) {
      file = bad;
      await reader.goto(origin + '#/groups');
      await reader.reload();
      await reader.getByText(/Update unavailable or unverified/).waitFor();
      await link(reader, 'Issue 2 · 2 articles').waitFor();
    }
    await reader.goto(second.slice(0, -2));
    await reader.getByRole('heading', { name: 'This edition could not be verified' }).waitFor();
  });

  await t.test('a new Wikipedia revision keeps a version only while its paragraph is unchanged, and says so', async () => {
    revision++;
    await reader.goto(origin + '#/wiki/Tea');
    await reader.reload();
    await reader.getByText(wording, { exact: true }).waitFor();
    await reader.getByText(/Written for an earlier Wikipedia revision/).waitFor();
    assert.equal(await link(reader, 'Compare Wikipedia revisions').getAttribute('href'), '#/wiki/Tea/changes?from=48&to=49');

    revision = rewritten;
    await reader.reload();
    await reader.getByText(/uses a different starting revision/).waitFor();
    assert.equal(await link(reader, 'Compare Wikipedia revisions').getAttribute('href'), '#/wiki/Tea/changes?from=48&to=50');
    await reader.getByText('Rewritten second sentence.', { exact: true }).waitFor();
    assert.equal(await reader.getByText(wording, { exact: true }).count(), 0);
    await link(reader, 'Read the saved passage').click();
    await reader.getByText(/Original passage confirmed/).waitFor();
    await reader.locator('.version-page > div > .fork-wording').filter({ hasText: wording }).waitFor();
  });

  await link(reader, 'Groups you follow').click();
  await button(reader, 'Unfollow ' + editionName).click();
  await link(reader, 'Infinipedia home').click();
  await reader.goto(origin + '#/wiki/Tea');
  await reader.locator('.live-credit').waitFor();
  assert.deepEqual(errors, []);
});
