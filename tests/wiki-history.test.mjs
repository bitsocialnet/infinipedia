import assert from 'node:assert/strict';
import test from 'node:test';
import { openSite } from './browser.mjs';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: true });
test('a saved article can be checked, compared and edited at the chosen revision', async (t) => {
  const { browser, origin } = await openSite(t);
  const a = await browser.newPage({ viewport: { width: 390, height: 844 } });
  a.setDefaultTimeout(5000);
  const counts = { info: 0, history: 0 };
  let latest = 12;
  let pending;
  let fail = false;
  const errors = [];
  const parsed = [];
  a.on('pageerror', (error) => errors.push(error.message));
  await a.route('https://en.wikipedia.org/**', async (route) => {
    const query = new URL(route.request().url()).searchParams;
    const page = (info) => route.fulfill({ json: { query: { pages: [{ title: 'Tea', ...info }] } } });
    if (query.get('prop') === 'info') {
      counts.info++;
      assert.equal(query.get('titles'), 'Tea');
      if (pending) await pending.promise;
      if (fail) return route.fulfill({ status: 502, body: '' });
      return page({ lastrevid: latest });
    }
    if (query.get('prop') === 'revisions') {
      counts.history++;
      const revid = query.has('rvstart') ? 3 : latest;
      return page({
        revisions: [
          {
            revid,
            parentid: revid - 1,
            timestamp: '2025-02-03T11:32:23Z',
            parsedcomment: 'Move <a href="/wiki/Foo">a citation</a> and update text.',
            tags: ['mw-reverted'],
          },
        ],
      });
    }
    const revid = Number(query.get('oldid')) || (counts.info ? latest : 11);
    parsed.push(revid);
    const title = revid === 98 ? 'Wrong article' : 'Tea';
    return route.fulfill({
      json: {
        parse: { title, revid, text: '<p>Tea is a ' + (revid < 12 ? 'drink' : 'beverage') + '.</p><h2 id="Early_history">Early history</h2><p>The first records.</p>' },
      },
    });
  });
  await a.goto(origin + '#/wiki/Tea');
  await button(a, 'Save this article').click();
  await button(a, 'Remove from Saved').waitFor();
  await link(a, 'Saved').first().click();
  await link(a, 'Tea').waitFor();
  await a.reload();
  await link(a, 'Tea').waitFor();
  assert.deepEqual(counts, { info: 0, history: 0 }, 'Nothing is checked until the reader asks');
  await button(a, 'Check for changes').click();
  await link(a, 'See what changed').click();
  await a.locator('.compare-change').waitFor();
  assert.deepEqual(
    parsed.sort((x, y) => x - y),
    [11, 11, 12],
  );
  assert.equal(await a.locator('.compare-change del').innerText(), 'drink');
  assert.equal(await a.locator('.compare-change ins').innerText(), 'beverage');
  assert.equal(await link(a, 'See every change on Wikipedia').getAttribute('href'), 'https://en.wikipedia.org/w/index.php?oldid=11&diff=12');
  await button(a, 'Mark as read').click();
  await link(a, 'Read this text').click();
  await a.getByText('An older text from Wikipedia.').waitFor();
  await a.getByText('Tea is a beverage.').waitFor();
  await link(a, 'History').click();
  await a.getByText('Move a citation and update text.').waitFor();
  await a.getByText('Later reverted').waitFor();
  assert.equal(await link(a, 'Discussion on Wikipedia').getAttribute('href'), 'https://en.wikipedia.org/wiki/Talk%3ATea');
  await button(a, 'Compare with latest').click();
  await a.getByText('Nothing has changed since then.').waitFor();
  await link(a, 'Article').click();
  await link(a, 'Edit').click();
  await button(a, 'Tea is a beverage.').click();
  assert.equal(await a.getByLabel('Your text').inputValue(), 'Tea is a beverage.');
  await button(a, 'Cancel').click();
  await link(a, 'Saved').first().click();
  await button(a, 'Check for changes').click();
  await a.getByText('No changes', { exact: true }).waitFor();
  latest = 13;
  await button(a, 'Check for changes').click();
  await link(a, 'See what changed').click();
  await a.getByText(/These read the same/).waitFor();
  assert.equal(await a.locator('.compare-change').count(), 0);
  await a.goto(origin + '#/wiki/Tea/history');
  await button(a, 'Compare with a year ago').click();
  await a.waitForURL(/from=3&to=13/);
  await a.locator('.compare-change').waitFor();
  await a.goto(origin + '#/wiki/Tea/changes?from=11&to=98');
  await a.getByText(/do not both belong/).waitFor();
  await a.goto(origin + '#/wiki/Tea/changes?from=wrong&to=11');
  await a.getByText('This link needs two different Wikipedia texts to compare.').waitFor();
  await a.goto(origin + '#/library');
  fail = true;
  await button(a, 'Check for changes').click();
  await a.getByRole('alert').waitFor();
  await link(a, 'See what changed').waitFor();
  fail = false;
  pending = Promise.withResolvers();
  const start = a.waitForRequest((request) => request.url().includes('prop=info'));
  await button(a, 'Check for changes').click();
  await start;
  await button(a, 'Remove Tea').click();
  pending.resolve();
  await a.getByText(/Nothing saved yet/).waitFor();
  await a.reload();
  await a.getByText(/Nothing saved yet/).waitFor();
  const input = a.getByRole('combobox', { name: 'Search articles' });
  await input.fill('https://en.wikipedia.org/w/index.php?oldid=12#Early_history');
  await input.press('Enter');
  await a.getByText('Tea is a beverage.').waitFor();
  assert.match(a.url(), /wiki\/Tea\?oldid=12.*section=Early_history/);
  await a.locator('#passage-1:focus').waitFor();
  assert.equal(await a.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.deepEqual(errors, []);
});
