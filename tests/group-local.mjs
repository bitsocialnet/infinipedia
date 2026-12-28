// Runs a real group on a disposable node and drives it from the built reader: propose, approve, read, discuss.
// Usage: PKC_JS=/path/to/@pkcprotocol/pkc-js node --test tests/group-local.mjs   (see tests/group-node.mjs)
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { openSite } from './browser.mjs';
import { startGroupNode } from './group-node.mjs';

const text = 'Tea is a hot drink. It is made by steeping leaves in water.';
const article = `<div class="mw-parser-output"><p><b>Tea</b> is a hot drink. It is made by steeping leaves in water.</p><h2 id="History">History</h2><p>People have drunk tea for a long time.</p></div>`;

test('a proposal waits for a group editor, then reaches a follower who never signed in', { timeout: 120_000 }, async (t) => {
  const node = await startGroupNode();
  t.after(() => node.stop());
  const editorKey = await node.pkc.createSigner();
  // The same file the guide gives to group owners.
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
      await page.getByRole('button', { name: 'Your key', exact: true }).click();
      const dialog = page.getByRole('dialog');
      if (key) {
        await dialog.getByRole('button', { name: 'Use a backup key' }).click();
        await dialog.getByLabel('Bitsocial backup key').fill(key);
        await dialog.getByRole('button', { name: 'Import key' }).click();
        await dialog.getByText('Your key is ready').waitFor();
      } else {
        await dialog.getByLabel('Public display name').fill('Ada');
        await dialog
          .getByRole('button', { name: /key/i })
          .filter({ hasText: /create/i })
          .click();
        await dialog.getByText('Public address').waitFor();
      }
      await dialog.getByRole('button', { name: 'Close' }).click();
    }
    return Object.assign(page, { wikipediaMovesOn: () => (revision = 8) });
  }

  const writer = await person('');
  await writer.goto(origin + '#/group/' + address);
  await writer.getByRole('heading', { name: 'Kitchen Table' }).waitFor();
  await writer.getByText('No proposals are waiting.').waitFor();
  await writer.goto(origin + '#/wiki/Tea?full=1');
  await writer.getByRole('button', { name: 'Write a version' }).click();
  await writer.locator('#passage-0 .choose-passage').click();
  await writer.getByLabel('Your wording').fill('Tea is a drink made by steeping leaves in hot water. It can be served hot or cold.');
  await writer.getByLabel('Why change it?').fill('Tea can be cold');
  await writer.getByLabel('Source URL').fill('https://example.org/iced-tea');
  await writer.getByLabel('Did AI write any of this?').selectOption('checked');
  await writer.getByRole('button', { name: 'Sign and create link' }).click();
  await writer.getByText('The writer says AI helped').waitFor();
  await writer.getByText('Propose to a group').click();
  await writer.getByRole('button', { name: 'Send proposal' }).click();
  await writer.getByText('Proposal sent. It is waiting for the group’s editors.').waitFor();

  const editor = await person(editorKey.privateKey.replace(/=+$/, ''));
  const follower = await person();
  await follower.goto(origin + '#/group/' + address);
  await follower.getByRole('button', { name: 'Follow', exact: true }).click();
  await follower.getByRole('heading', { name: 'Waiting for approval (1)' }).waitFor();
  await t.test('a follower sees the queue but keeps reading Wikipedia until an editor approves', async () => {
    assert.equal(await follower.getByRole('button', { name: 'Approve' }).count(), 0);
    await follower.goto(origin + '#/wiki/Tea?full=1');
    await follower.getByText(text).waitFor();
    assert.equal(await follower.getByText('It can be served hot or cold.').count(), 0);
  });

  await editor.goto(origin + '#/group/' + address);
  await editor.getByRole('button', { name: 'Approve' }).click();
  await editor.getByText('Decision sent.').waitFor();
  await follower.goto(origin + '#/group/' + address);
  await follower.getByRole('heading', { name: 'Tea', exact: true }).waitFor();
  for (;;) {
    await follower.getByRole('button', { name: 'Check for updates' }).click();
    if (await follower.getByRole('link', { name: '0 replies' }).count()) break;
    await follower.waitForTimeout(1500);
  }

  await t.test('the approved version opens by default, offline and after Wikipedia moves the paragraph', async () => {
    await follower.route(node.network.gateways[0] + '/**', (route) => route.abort());
    follower.wikipediaMovesOn();
    await follower.goto(origin + '#/wiki/Tea?full=1');
    await follower.reload();
    await follower.getByText('A new first paragraph.').waitFor();
    await follower.getByText('It can be served hot or cold.').waitFor();
    assert.equal(await follower.getByText(text).count(), 0);
    await follower.unroute(node.network.gateways[0] + '/**');
  });

  await t.test('a reply answers the group’s question and appears in the discussion', async () => {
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
    await writer.getByText('Reply sent.').waitFor();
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
  assert.deepEqual(violations, []);
  assert.deepEqual(node.errors, []);
});
