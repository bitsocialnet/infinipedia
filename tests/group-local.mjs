// Runs a real community on a disposable node and drives it from the built reader: suggest, approve, read, discuss.
// Usage: PKC_JS=/path/to/@pkcprotocol/pkc-js node --test tests/group-local.mjs   (see tests/group-node.mjs)
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { cidOf } from '../src/lib/cid.ts';
import { versionPost } from '../src/lib/community/post.ts';
import { addEdit, readPassage } from '../src/lib/passage.ts';
import { openSite } from './browser.mjs';
import { startGroupNode } from './group-node.mjs';

// Accounts on the device, so the run needs no account service.
process.env.VITE_FORGE_RPC_URL = 'off';

const text = 'Tea is a hot drink. It is made by steeping leaves in water.';
const article = `<div class="mw-parser-output"><p><b>Tea</b> is a hot drink. It is made by steeping leaves in water.</p><h2 id="History">History</h2><p>People have drunk tea for a long time.</p></div>`;

test('a suggestion waits for an editor, then reaches a reader who never made an account', { timeout: 120_000 }, async (t) => {
  const node = await startGroupNode();
  t.after(() => node.stop());
  const editorKey = await node.pkc.createSigner();
  // The same file the guide gives to community owners.
  const { title, description, ...options } = JSON.parse(await readFile(new URL('../docs/group.example.json', import.meta.url), 'utf8'));
  const community = await node.pkc.createCommunity({ title, description });
  await community.edit({ ...options, roles: { [editorKey.address]: { role: 'moderator' } } });
  await community.start();
  const { address } = community;
  const { origin, browser } = await openSite(t);
  const violations = [];

  async function person(key) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript((providers) => localStorage.setItem('infinipedia:providers', JSON.stringify(providers)), node.network);
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    page.on('console', (message) => /Content Security Policy/.test(message.text()) && violations.push(message.text()));
    let revision = 7;
    await context.route('https://en.wikipedia.org/**', (route) => {
      const revid = Number(new URL(route.request().url()).searchParams.get('oldid')) || revision;
      return route.fulfill({
        json: { parse: { title: 'Tea', revid, text: revid === 8 ? article.replace('<p><b>Tea', '<p>A new first paragraph.</p><p><b>Tea') : article } },
      });
    });
    if (key !== undefined) {
      await page.goto(origin);
      await page.locator('.account-button').click();
      const dialog = page.getByRole('dialog');
      if (key) {
        await dialog.getByRole('button', { name: 'Use a recovery key' }).click();
        await dialog.getByLabel('Recovery key', { exact: true }).fill(key);
        await dialog.getByRole('button', { name: 'Open my account' }).click();
        await dialog.getByText('Your account is ready').waitFor();
      } else {
        await dialog.getByLabel('Name', { exact: true }).fill('Ada');
        await dialog.getByRole('button', { name: 'Create account', exact: true }).click();
        await dialog.getByText('Public address').waitFor();
      }
      await dialog.getByRole('button', { name: 'Close' }).click();
    }
    return Object.assign(page, { wikipediaMovesOn: () => (revision = 8) });
  }

  const writer = await person('');
  await writer.goto(origin + '#/group/' + address);
  await writer.getByRole('heading', { name: 'Kitchen Table' }).waitFor();
  await writer.getByText('Nothing published yet.').waitFor();
  await writer.goto(origin + '#/wiki/Tea');
  await writer.getByRole('link', { name: 'Edit', exact: true }).click();
  await writer.locator('#passage-0 .choose-passage').click();
  await writer.getByLabel('Your text').fill('Tea is a drink made by steeping leaves in hot water. It can be served hot or cold.');
  await writer.getByLabel('Why change it?').fill('Tea can be cold');
  await writer.getByLabel('Link to a source').fill('https://example.org/iced-tea');
  await writer.getByLabel('Did AI write any of this?').selectOption('checked');
  await writer.getByRole('button', { name: 'Save and get a link' }).click();
  await writer.getByText('Suggest to a community').waitFor();
  await writer.getByText('Suggest to a community').click();
  await writer.getByRole('button', { name: 'Send suggestion' }).click();
  await writer.getByText('Sent. It is waiting for the community’s editors.').waitFor();

  const editor = await person(editorKey.privateKey.replace(/=+$/, ''));
  const follower = await person();
  await follower.goto(origin + '#/group/' + address);
  await follower.getByRole('button', { name: 'Add to my points of view', exact: true }).click();
  await follower.getByRole('heading', { name: 'Waiting for approval (1)' }).waitFor();
  await t.test('a reader sees the queue but keeps reading Wikipedia until an editor approves', async () => {
    assert.equal(await follower.getByRole('button', { name: 'Approve' }).count(), 0);
    await follower.goto(origin + '#/wiki/Tea');
    await follower.getByText(text).waitFor();
    assert.equal(await follower.getByText('It can be served hot or cold.').count(), 0);
  });

  await editor.goto(origin + '#/group/' + address);
  await editor.getByRole('button', { name: 'Approve' }).click();
  await editor.getByText('Sent. It shows here in about a minute.').waitFor();
  await follower.goto(origin + '#/group/' + address);
  await follower.getByRole('heading', { name: 'Tea', exact: true }).waitFor();
  for (;;) {
    await follower.getByRole('button', { name: 'Check for updates' }).click();
    if (await follower.getByRole('link', { name: '0 replies' }).count()) break;
    await follower.waitForTimeout(1500);
  }

  await t.test('the approved edit is in the menu and opens first once chosen, offline and after Wikipedia moves the paragraph', async () => {
    await follower.route(node.network.gateways[0] + '/**', (route) => route.abort());
    follower.wikipediaMovesOn();
    await follower.goto(origin + '#/wiki/Tea');
    await follower.reload();
    await follower.getByText('A new first paragraph.').waitFor();
    await follower.getByText(text).waitFor();
    await follower.getByRole('button', { name: '2 points of view' }).click();
    await follower
      .locator('.view-menu')
      .getByRole('link', { name: /^Kitchen Table/ })
      .waitFor();
    await follower.getByRole('link', { name: 'Choose which opens first' }).click();
    await follower.getByRole('radio', { name: /^Kitchen Table/ }).check();
    await follower.goto(origin + '#/wiki/Tea');
    await follower.getByText('It can be served hot or cold.').waitFor();
    assert.equal(await follower.getByText(text).count(), 0);
    await follower.unroute(node.network.gateways[0] + '/**');
  });

  await t.test('a reply answers the community’s question and appears in the discussion', async () => {
    await writer.goto(origin + '#/group/' + address);
    for (;;) {
      await writer.getByRole('button', { name: 'Check for updates' }).click();
      if (await writer.getByRole('link', { name: '0 replies' }).count()) break;
      await writer.waitForTimeout(1500);
    }
    await writer.getByRole('link', { name: '0 replies' }).click();
    await writer.getByLabel('Your reply').fill('Thanks. Iced tea counts too.');
    await writer.getByRole('button', { name: 'Reply', exact: true }).click();
    await writer.getByText('Type the word "source" to show you read the rules.').waitFor();
    await writer.getByLabel('Your answer').fill('source');
    await writer.getByRole('button', { name: 'Send answer' }).click();
    await writer.getByText('Sent. Your reply shows here in about a minute.').waitFor();
    for (;;) {
      await writer.reload();
      const shown = writer.getByText('Thanks. Iced tea counts too.');
      if (
        await shown.waitFor({ timeout: 4000 }).then(
          () => true,
          () => false,
        )
      )
        break;
    }
  });

  await t.test('changing a post after its approval does not change what readers get', async () => {
    const signer = await node.pkc.createSigner();
    const key = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
    const suggestion = async (reason) => {
      const original = { title: 'Tea', revision: 7, version: await cidOf('article'), passage: 2, live: true, quote: 'People have drunk tea for a long time.' };
      const edit = { wording: reason + '.', source: 'https://example.org/tea', author: 'Lee', reason, ai: 'unchecked' };
      const token = await addEdit({ original, edits: [] }, edit, key);
      return versionPost(await readPassage(token), token);
    };
    const send = async (publication) => {
      const verdict = new Promise((resolve) => publication.once('challengeverification', resolve));
      publication.once('challenge', () => void publication.publishChallengeAnswers({ challengeAnswers: { 0: 'source', 1: 'source' } }).catch(() => {}));
      await publication.publish();
      const { challengeSuccess, commentUpdate } = await verdict;
      assert.equal(challengeSuccess, true);
      return commentUpdate?.cid;
    };
    const commentCid = await send(await node.pkc.createComment({ communityAddress: address, signer, ...(await suggestion('What the editor approved')) }));
    await send(await node.pkc.createCommentModeration({ communityAddress: address, signer: editorKey, commentCid, commentModeration: { approved: true } }));
    const { content } = await suggestion('Swapped in afterwards');
    await send(await node.pkc.createCommentEdit({ communityAddress: address, signer, commentCid, content }));
    for (;;) {
      const { posts } = await node.pkc.getCommunity({ address });
      if (Object.values(posts.pages).some((page) => page?.comments.some((post) => post.approved && post.content === content))) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    const reader = await person();
    await reader.goto(origin + '#/group/' + address);
    const edits = reader.locator('.community-entries').first().getByRole('listitem');
    await edits.first().waitFor();
    while ((await edits.count()) < 2) {
      await reader.getByRole('button', { name: 'Check for updates' }).click();
      await reader.waitForTimeout(1500);
    }
    const shown = edits.first().getByText(/What the editor approved|Swapped in afterwards/);
    await shown.first().waitFor();
    assert.match(await shown.first().innerText(), /What the editor approved/);
    assert.equal(await reader.getByText('Swapped in afterwards').count(), 0);
  });
  assert.deepEqual(violations, []);
  assert.deepEqual(node.errors, []);
});
