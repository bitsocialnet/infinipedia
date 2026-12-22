import assert from 'node:assert/strict';
import test from 'node:test';
import { openSite } from './browser.mjs';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: true });
test('a watched article can be checked, compared and edited at the chosen revision', async (t) => {
  const { browser, origin } = await openSite(t);
  const a = await browser.newPage({ viewport: { width: 390, height: 844 } });
  a.setDefaultTimeout(5000);
  const counts = { info: 0, history: 0, topics: 0 };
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
    if (query.get('page') === 'Talk:Tea') {
      counts.topics++;
      return route.fulfill({
        json: {
          parse: {
            revid: 77,
            sections: [
              { toclevel: 1, line: '<b>Cold tea?</b>', anchor: 'Cold_tea?' },
              { toclevel: 2, line: 'A reply', anchor: 'A_reply' },
            ],
          },
        },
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
  await button(a, 'Watch').click();
  await link(a, 'View list').click();
  await a.getByText('Watching from revision 11').waitFor();
  await a.reload();
  await a.getByText('Watching from revision 11').waitFor();
  assert.deepEqual(counts, { info: 0, history: 0, topics: 0 });
  await button(a, 'Check Wikipedia').click();
  await link(a, 'Compare changes').click();
  await a.locator('.compare-change').waitFor();
  assert.deepEqual(
    parsed.sort((x, y) => x - y),
    [11, 11, 12],
  );
  assert.equal(await a.locator('.compare-change del').innerText(), 'drink');
  assert.equal(await a.locator('.compare-change ins').innerText(), 'beverage');
  assert.equal(await link(a, 'Full Wikipedia diff').getAttribute('href'), 'https://en.wikipedia.org/w/index.php?oldid=11&diff=12');
  await button(a, 'Mark reviewed').click();
  await link(a, 'Read this revision').click();
  await a.getByText(/Viewing Wikipedia revision 12/).waitFor();
  await a.getByText('Tea is a beverage.').waitFor();
  await link(a, 'History').click();
  await button(a, 'Compare with latest').click();
  await a.getByText('You are reading the latest revision.').waitFor();
  await button(a, 'Recent edits').click();
  await a.getByText('Move a citation and update text.').waitFor();
  await a.getByText(/Later reverted/).waitFor();
  await button(a, 'Talk topics').click();
  assert.equal(await link(a, 'Cold tea?').getAttribute('href'), 'https://en.wikipedia.org/w/index.php?oldid=77#Cold_tea%3F');
  assert.equal(await a.getByText('A reply').count(), 0);
  await link(a, 'Read').click();
  await button(a, 'Write a version').click();
  await button(a, 'Tea is a beverage.').click();
  assert.equal(await a.getByLabel('Your wording').inputValue(), 'Tea is a beverage.');
  await button(a, 'Cancel').click();
  await link(a, 'View list').click();
  await a.getByText('Watching from revision 12').waitFor();
  await button(a, 'Check Wikipedia').click();
  await a.getByText(/Up to date/).waitFor();
  latest = 13;
  await button(a, 'Check Wikipedia').click();
  await link(a, 'Compare changes').click();
  await a.getByText(/paragraphs and headings match/).waitFor();
  assert.equal(await a.locator('.compare-change').count(), 0);
  await a.goto(origin + '#/wiki/Tea/history');
  await button(a, 'Compare with a year ago').click();
  await a.locator('.revision-pair').waitFor();
  assert.match(a.url(), /from=3&to=13/);
  await a.goto(origin + '#/wiki/Tea/changes?from=11&to=98');
  await a.getByText(/do not both belong/).waitFor();
  await a.goto(origin + '#/wiki/Tea/changes?from=wrong&to=11');
  await a.getByText('Use two different revision numbers to compare changes.').waitFor();
  await a.goto(origin + '#/library');
  fail = true;
  await button(a, 'Check Wikipedia').click();
  await a.getByRole('alert').waitFor();
  await link(a, 'Compare changes').waitFor();
  fail = false;
  pending = Promise.withResolvers();
  const start = a.waitForRequest((request) => request.url().includes('prop=info'));
  await button(a, 'Check Wikipedia').click();
  await start;
  await button(a, 'Stop watching Tea').click();
  pending.resolve();
  await a.getByText(/Choose Watch/).waitFor();
  await a.reload();
  assert.equal(await a.locator('.watchlist li').count(), 0);
  const input = a.getByRole('combobox');
  await input.fill('https://en.wikipedia.org/w/index.php?oldid=12#Early_history');
  await input.press('Enter');
  await a.getByText('Tea is a beverage.').waitFor();
  assert.match(a.url(), /wiki\/Tea\?oldid=12.*section=Early_history/);
  await a.locator('#passage-1:focus').waitFor();
  await a.goto(origin + '#/wiki/Pluto');
  const select = a.getByRole('combobox', { name: 'Version', exact: true });
  assert.match(await select.locator('option:checked').innerText(), /Wikipedia baseline/);
  await select.selectOption({ label: 'Infinipedia Guides' });
  await a.getByText('The version published by Infinipedia Guides').waitFor();
  assert.equal(await a.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.deepEqual(errors, []);
});
