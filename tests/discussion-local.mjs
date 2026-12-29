// Runs the general discussion on a disposable node and drives it from the built reader: post, answer the question, reply, remove.
// Usage: PKC_JS=/path/to/@pkcprotocol/pkc-js node --test tests/discussion-local.mjs   (see tests/group-node.mjs)
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { generalDiscussion } from '../src/site.ts';
import { openSite } from './browser.mjs';
import { startGroupNode } from './group-node.mjs';

// Accounts on the device, so the run needs no account service.
process.env.VITE_FORGE_RPC_URL = 'off';

test('a discussion about an article reaches a reader without an account, and can be taken back', { timeout: 150_000 }, async (t) => {
  const node = await startGroupNode();
  t.after(() => node.stop());
  const moderatorKey = await node.pkc.createSigner();
  // The same file our own community uses.
  const { title, description, ...options } = JSON.parse(await readFile(new URL('../docs/discussion.example.json', import.meta.url), 'utf8'));
  const community = await node.pkc.createCommunity({ title, description });
  await community.edit({ ...options, roles: { [moderatorKey.address]: { role: 'moderator' } } });
  await community.start();
  const { address } = community;
  const localDiscussion = { name: 'local-discussion', transform: (code, id) => (id.endsWith('/src/site.ts') ? code.replace(generalDiscussion.address, address) : undefined) };
  const { origin, browser } = await openSite(t, [localDiscussion]);
  const violations = [];

  async function person(key) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript((providers) => localStorage.setItem('infinipedia:providers', JSON.stringify(providers)), node.network);
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    page.on('dialog', (dialog) => dialog.accept());
    page.on('console', (message) => /Content Security Policy/.test(message.text()) && violations.push(message.text()));
    await context.route('https://en.wikipedia.org/**', (route) => {
      const name = new URL(route.request().url()).searchParams.get('page') ?? 'Tea';
      return route.fulfill({ json: { parse: { title: name, revid: 7, text: `<div class="mw-parser-output"><p><b>${name}</b> is a drink.</p></div>` } } });
    });
    if (key) {
      await page.goto(origin);
      await page.locator('.account-button').click();
      const dialog = page.getByRole('dialog');
      await dialog.getByRole('button', { name: 'Use a recovery key' }).click();
      await dialog.getByLabel('Recovery key', { exact: true }).fill(key);
      await dialog.getByRole('button', { name: 'Open my account' }).click();
      await dialog.getByText('Your account is ready').waitFor();
      await dialog.getByRole('button', { name: 'Close' }).click();
    }
    return page;
  }
  const topicLink = (page, name) => page.getByRole('link', { name, exact: true });
  async function until(page, ready) {
    while (!(await ready())) {
      await page.waitForTimeout(1500);
      await page.reload();
      await page.waitForTimeout(1500);
    }
  }
  async function answer(page) {
    const [a, sign, b] = (await page.locator('.group-question-text').innerText()).split(' ');
    await page.getByLabel('Your answer').fill(String(sign === '+' ? +a + +b : +a - +b));
    await page.getByRole('button', { name: 'Send answer' }).click();
  }
  async function start(page, name, text) {
    await page.getByRole('button', { name: 'Start a discussion' }).click();
    await page.getByLabel('Title', { exact: true }).fill(name);
    await page.getByLabel('Message', { exact: true }).fill(text);
    await page.getByRole('button', { name: 'Post', exact: true }).click();
  }

  const writer = await person();
  await writer.goto(origin + '#/wiki/Tea');
  await writer.getByRole('link', { name: 'Discussion', exact: true }).click();
  await writer.getByText('No discussions yet.').waitFor();
  await writer.getByRole('button', { name: 'Start a discussion' }).click();
  await writer.getByText('You need an account to start a discussion.').waitFor();
  await writer.locator('.key-needed').getByRole('button', { name: 'Create account' }).click();
  const dialog = writer.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('Ada');
  await dialog.getByRole('button', { name: 'Create account', exact: true }).click();
  await dialog.getByText('Public address').waitFor();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await writer.getByLabel('Title', { exact: true }).fill('Is iced tea tea?');
  await writer.getByLabel('Message', { exact: true }).fill('The opening says hot. See https://example.org/iced, which says otherwise.');
  await writer.getByRole('button', { name: 'Post', exact: true }).click();
  await answer(writer);
  await writer.getByText('Posted. Other people can see it in about a minute.').waitFor();
  await topicLink(writer, 'Is iced tea tea?').waitFor();
  await writer.getByRole('link', { name: 'Discussion 1' }).waitFor();

  await t.test('someone who posted before is not asked again', async () => {
    await start(writer, 'A second question', 'No sum this time.');
    await topicLink(writer, 'A second question').waitFor();
    assert.equal(await writer.locator('.group-question').count(), 0);
    // Both posts stay in the writer's list while the community has yet to publish either one.
    for (const tab of ['History', 'Discussion', 'History', 'Discussion']) await writer.locator('.tabs').getByRole('link', { name: tab }).click();
    await writer.getByRole('link', { name: 'Discussion 2' }).waitFor();
    await writer.waitForTimeout(700);
    assert.equal(await writer.locator('.discussions h3').count(), 2);
  });

  const reader = await person();
  await t.test('a reader without an account finds it on that article and no other', async () => {
    await reader.goto(origin + '#/wiki/Tea/discussion');
    await until(reader, async () => (await topicLink(reader, 'A second question').count()) && (await topicLink(reader, 'Is iced tea tea?').count()));
    await reader.getByRole('link', { name: 'Discussion 2' }).waitFor();
    await topicLink(reader, 'Is iced tea tea?').click();
    assert.equal(await reader.getByRole('link', { name: 'https://example.org/iced', exact: true }).getAttribute('href'), 'https://example.org/iced');
    assert.equal(await reader.getByRole('button', { name: 'Remove' }).count(), 0);
    await reader.goto(origin + '#/wiki/Coffee/discussion');
    await reader.getByText('No discussions yet.').waitFor();
    await reader.goto(origin + '#/group/' + address);
    await reader.getByRole('heading', { name: 'Recent discussions' }).waitFor();
    assert.equal(await reader.locator('.entry-meta').getByRole('link', { name: 'Tea', exact: true }).count(), 2);
  });

  const moderator = await person(moderatorKey.privateKey.replace(/=+$/, ''));
  await moderator.goto(origin + '#/wiki/Tea/discussion');
  await topicLink(moderator, 'Is iced tea tea?').click();
  await t.test('a reply shows up, and a moderator can remove a discussion', async () => {
    await until(moderator, async () => await moderator.getByText('No replies yet.').count());
    await moderator.getByLabel('Your reply').fill('It is. I will suggest an edit.');
    await moderator.getByRole('button', { name: 'Reply', exact: true }).click();
    await moderator.getByText('Sent. Your reply shows here in about a minute.').waitFor();
    await until(moderator, async () => await moderator.getByText('It is. I will suggest an edit.').count());
    await moderator.goto(origin + '#/wiki/Tea/discussion');
    await topicLink(moderator, 'A second question').click();
    await moderator.getByRole('button', { name: 'Remove', exact: true }).click();
    await moderator.getByRole('link', { name: 'Discussion 1' }).waitFor();
    assert.equal(await topicLink(moderator, 'A second question').count(), 0);
  });

  await t.test('a writer can take back their own post, and it leaves everyone’s list', async () => {
    await writer.goto(origin + '#/wiki/Tea/discussion');
    await topicLink(writer, 'Is iced tea tea?').click();
    await writer.getByRole('heading', { name: 'Is iced tea tea?', level: 1 }).waitFor();
    const shared = writer.url();
    await writer.getByRole('button', { name: 'Remove', exact: true }).click();
    await writer.getByRole('button', { name: 'Start a discussion' }).waitFor();
    assert.equal(await topicLink(writer, 'Is iced tea tea?').count(), 0);
    await reader.goto(origin + '#/wiki/Tea/discussion');
    await until(reader, async () => await reader.getByText('No discussions yet.').count());
    const visitor = await person();
    await visitor.goto(shared);
    await visitor.getByRole('heading', { name: 'This post was removed or is too old to show' }).waitFor();
  });

  await t.test('a post that names no article is refused', async () => {
    const signer = await node.pkc.createSigner();
    const post = await node.pkc.createComment({ signer, communityAddress: address, title: 'Buy now', content: 'https://example.org' });
    const verdict = new Promise((resolve) => post.once('challengeverification', resolve));
    await post.publish();
    const { challengeSuccess, challengeErrors } = await verdict;
    assert.equal(challengeSuccess, false);
    assert.match(JSON.stringify(challengeErrors), /Start the discussion from an article/);
  });
  assert.deepEqual(violations, []);
  assert.deepEqual(node.errors, []);
});
