import assert from 'node:assert/strict';
import test from 'node:test';
import { articleLink, linkedArticle } from '../src/lib/community/post.ts';
import { generalDiscussion, openSourceAi } from '../src/site.ts';
import { openSite, withoutWikipedia } from './browser.mjs';

const writer = '12D3KooWGC8pj3dBzkJZLSjWPqQbLKH5bqCdCbLu8oYyBYTeKvJ1';

test('a post names its article by its web address, and nothing else counts', () => {
  for (const title of ['Pluto', 'Llama (language model)', 'C++', 'AC/DC', 'Tōkyō', '100% renewable energy', 'What Is Life?'])
    assert.equal(linkedArticle(articleLink(title)), title);
  assert.equal(articleLink('Llama (language model)'), 'https://infinipedia.net/#/wiki/Llama_(language_model)');
  assert.equal(linkedArticle(articleLink('Pluto') + '/compare?view=planet'), 'Pluto', 'a link copied from another tab still names the article');
  for (const other of [
    undefined,
    '',
    'nonsense',
    'https://infinipedia.net/',
    'https://infinipedia.net/#/wiki/',
    'https://infinipedia.net/#/wiki/%E0%A4%A',
    'https://infinipedia.net.example/#/wiki/Pluto',
    'https://example.org/#/wiki/Pluto',
    'https://en.wikipedia.org/wiki/Pluto',
  ])
    assert.equal(linkedArticle(other), undefined, String(other));
});

test('the Discussion tab collects posts about one article from chosen communities only', { timeout: 60_000 }, async (t) => {
  const { origin, browser } = await openSite(t);
  const now = Math.floor(Date.now() / 1000);
  const topic = (post, article, title, hours, more) => ({
    post,
    article,
    title,
    text: 'Read https://example.org/survey. It is <b>short</b>.',
    writer,
    at: now - hours * 3600,
    standing: 'open',
    replies: 0,
    ...more,
  });
  const group = (address, title, topics) => ({ address, title, rules: [], editors: {}, updatedAt: now, approval: false, entries: [], topics });
  const groups = [
    group(generalDiscussion.address, generalDiscussion.name, [
      topic('QmNew', 'Pluto', 'Newest post', 1),
      topic('QmBusy', 'Pluto', 'Older post with a new reply', 9, { replies: 3, lastReplyAt: now - 60, writerName: 'Ada' }),
      topic('QmWait', 'Pluto', 'Not approved yet', 1, { standing: 'waiting' }),
      topic('QmElse', 'Ceres (dwarf planet)', 'About another article', 1),
    ]),
    group(openSourceAi.address, openSourceAi.name, [topic('QmOther', 'Pluto', 'From a community nobody added', 1)]),
  ];
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  await withoutWikipedia(context);
  // Services that never answer, so only the copies on this device are shown.
  await context.addInitScript((saved) => {
    localStorage.setItem('infinipedia:providers', JSON.stringify({ route: 'services', gateways: ['http://127.0.0.1:9'], pubsub: ['http://127.0.0.1:9'], routers: ['http://127.0.0.1:9'] }));
    for (const item of saved) localStorage.setItem('infinipedia:group:' + item.address, JSON.stringify({ checkedAt: Date.now(), group: item }));
  }, groups);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  await page.goto(origin + '#/wiki/Pluto');
  await page.getByRole('link', { name: 'Discussion 2' }).click();
  await page.getByRole('link', { name: 'Newest post' }).waitFor();
  assert.deepEqual(await page.locator('.discussions h3').allInnerTexts(), ['Older post with a new reply', 'Newest post']);
  assert.match(await page.locator('.discussions .entry-meta').first().innerText(), /^Ada .*3 replies$/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  const heights = await page.locator('.tabs-end > *').evaluateAll((items) => new Set(items.map((item) => Math.round(item.getBoundingClientRect().bottom))).size);
  assert.equal(heights, 1, 'Edit, History and Save stay together when the tabs need two lines');

  await page.getByRole('link', { name: 'Newest post' }).click();
  await page.getByRole('heading', { name: 'Newest post', level: 1 }).waitFor();
  const link = page.getByRole('link', { name: 'https://example.org/survey', exact: true });
  assert.match(await link.getAttribute('rel'), /nofollow/);
  assert.ok(await page.getByText('It is <b>short</b>.').isVisible(), 'a post is shown as plain text');
  await page.locator('.breadcrumb').getByRole('link', { name: 'Discussion' }).click();
  await page.getByRole('link', { name: 'Older post with a new reply' }).waitFor();

  await page.goto(origin + '#/group/' + generalDiscussion.address);
  await page.getByRole('heading', { name: 'Recent discussions' }).waitFor();
  assert.equal(await page.locator('.community-entries li').count(), 3);
  assert.equal(await page.getByRole('button', { name: 'Add to my points of view' }).count(), 0);
  assert.equal(await page.getByRole('heading', { name: 'Published' }).count(), 0);
});
