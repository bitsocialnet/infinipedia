import assert from 'node:assert/strict';
import test from 'node:test';
import { cidOf } from '../src/lib/cid.ts';
import { signIssue } from '../src/lib/issue.ts';
import { addEdit } from '../src/lib/passage.ts';
import { openSite } from './browser.mjs';

const endpoint = 'https://raw.githubusercontent.com/example/kitchen/main/infinipedia.json';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const card = (page, name) => page.locator('.view-choices li').filter({ hasText: name });
async function issues(name, feed = '') {
  const key = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
  const original = { title: 'Tea', revision: 1, version: await cidOf('article'), passage: 0, live: true, quote: 'Tea is a beverage.' };
  const token = await addEdit({ original, edits: [] }, { wording: 'Tea is a drink.', source: 'https://example.org/tea', author: 'Lee', reason: 'Shorten.' }, key);
  const draft = { name, principles: 'First issue.', feed, versions: [token] };
  const first = await signIssue(draft, undefined, key);
  const second = await signIssue({ ...draft, principles: 'Second issue.' }, first, key);
  const third = await signIssue({ ...draft, principles: 'Third issue.' }, second, key);
  return { first, second, third, name };
}

test('an update in progress respects removals and other tabs', async (t) => {
  const { origin, browser } = await openSite(t);
  const first = await issues('Tea Desk', endpoint);
  const other = await issues('Food Desk');
  const openIssue = (page, token) => page.goto(origin + '#/edition/' + token);
  async function follow(page, issue) {
    await openIssue(page, issue.first);
    await button(page, 'Add to my points of view').click();
    await page.getByRole('link', { name: 'Added to your points of view' }).click();
  }
  async function start(subtest) {
    const context = await browser.newContext();
    subtest.after(() => context.close());
    const a = await context.newPage();
    a.setDefaultTimeout(6000);
    await a.addInitScript(() => {
      // A second tab may finish a write before the first tab sees the storage event.
      window.addEventListener(
        'storage',
        (event) => {
          if (event.key === 'infinipedia:personal-editions:v1') event.stopImmediatePropagation();
        },
        { capture: true },
      );
      const original = window.fetch;
      window.fetch = (url, options) => {
        if (String(url).startsWith('https://raw.githubusercontent.com/'))
          options?.signal?.addEventListener('abort', () => {
            window.cancelled = true;
          });
        return original(url, options);
      };
    });
    const pending = Promise.withResolvers();
    const arrived = Promise.withResolvers();
    const respond = (route, issue) => route.fulfill({ json: { issue }, headers: { 'Access-Control-Allow-Origin': '*' } });
    await a.route(endpoint, async (route) => {
      arrived.resolve();
      await pending.promise;
      await respond(route, first.second);
    });
    subtest.after(() => pending.resolve());
    await follow(a, other);
    await follow(a, first);
    await arrived.promise;
    const peer = async (token) => {
      const b = await context.newPage();
      b.setDefaultTimeout(6000);
      await b.route(endpoint, (route) => respond(route, first.first));
      await openIssue(b, token);
      await b.getByRole('button', { name: /Use update/ }).click();
      await b.getByRole('link', { name: 'Added to your points of view' }).waitFor();
      await b.close();
    };
    return { a, peer, finish: () => pending.resolve() };
  }
  await t.test('removing a collection before a response arrives keeps it removed', async (subtest) => {
    const { a, finish } = await start(subtest);
    a.once('dialog', (dialog) => dialog.accept());
    await button(a, 'Remove Tea Desk').click();
    await card(a, first.name).waitFor({ state: 'detached' });
    finish();
    await a.waitForFunction(() => window.cancelled || document.body.innerText.includes('Second issue.'));
    assert.equal(await card(a, first.name).count(), 0);
    await a.reload();
    await card(a, other.name).waitFor();
    assert.equal(await card(a, first.name).count(), 0);
  });
  await t.test('two unrelated publishers can update before the storage notification', async (subtest) => {
    const { a, peer, finish } = await start(subtest);
    await peer(other.second);
    finish();
    await a.getByText(/could not be loaded|Updated/).waitFor();
    assert.equal(await card(a, first.name).getByText('Second issue.').count(), 1);
    await card(a, other.name).getByText('Second issue.').waitFor();
    await a.reload();
    await card(a, other.name).getByText('Second issue.').waitFor();
    await card(a, first.name).getByText('Second issue.').waitFor();
  });
  await t.test('another tab saving a newer issue prevents a late older update', async (subtest) => {
    const { a, peer, finish } = await start(subtest);
    await peer(first.third);
    finish();
    await card(a, first.name).getByText('Third issue.').waitFor();
    await a.reload();
    await card(a, first.name).getByText('Third issue.').waitFor();
  });
});
