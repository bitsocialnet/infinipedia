import assert from 'node:assert/strict';
import test from 'node:test';
import { cidOf } from '../src/lib/cid.ts';
import { postToken, versionPost } from '../src/lib/community/post.ts';
import { addressOf, transportOf } from '../src/lib/community/peers.ts';
import { defaultProviders, parseProviders, providerUrl } from '../src/lib/community/providers.ts';
import { addEdit, readPassage } from '../src/lib/passage.ts';
import { openSite } from './browser.mjs';

const key = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
const paragraphs = ['Tea is a drink.', 'It is made from leaves.', 'People drink it hot.'];
async function version(passage, wording) {
  const original = { title: 'Tea', revision: 1, version: await cidOf('article'), passage, live: true, quote: paragraphs[passage] };
  return addEdit({ original, edits: [] }, { wording, source: 'https://example.org/tea', author: 'Lee', reason: 'Add detail.', ai: 'unchecked' }, key);
}

test('a version travels as an ordinary post that any client can read, and comes back intact', async () => {
  const token = await version(0, 'Tea is an infusion.');
  const { title, content } = versionPost(await readPassage(token), token);
  assert.equal(title, 'Tea: Add detail.');
  assert.match(content, /^Tea is an infusion\.\n\nSource: https:\/\/example\.org\/tea/);
  assert.equal(postToken(content), token);
  const older = await version(0, 'An earlier attempt.');
  assert.equal(postToken(`In reply to https://infinipedia.net/#/v/${older}\n\n${content}`), token);
  for (const other of [undefined, '', 'Hello', 'https://infinipedia.net/#/v/short', `#/v/${'x'.repeat(32001)}`]) assert.equal(postToken(other), undefined);
});

test('providers are HTTPS or local, without logins, and a bad list never replaces a good one', () => {
  assert.equal(providerUrl(' https://gateway.example/ '), 'https://gateway.example');
  assert.equal(providerUrl('http://127.0.0.1:5001/api/v0'), 'http://127.0.0.1:5001/api/v0');
  for (const bad of ['http://gateway.example', 'https://me:secret@gateway.example', 'https://gateway.example/?key=1', 'javascript:alert(1)', 'gateway.example', ''])
    assert.equal(providerUrl(bad), undefined, bad);
  assert.deepEqual(parseProviders(defaultProviders), defaultProviders);
  for (const bad of [null, {}, { gateways: [], pubsub: ['https://a.example'] }, { gateways: ['https://a.example', 'nonsense'], pubsub: ['https://a.example'] }])
    assert.equal(parseProviders(bad), undefined);
});

test('a list saved before direct connections existed keeps to the services its reader chose', () => {
  const old = { gateways: ['https://a.example'], pubsub: ['https://b.example'] };
  assert.deepEqual(parseProviders(old), { ...old, route: 'services', routers: defaultProviders.routers });
  assert.equal(parseProviders({ ...old, route: 'peers' }).route, 'peers');
  assert.equal(parseProviders({ ...old, route: 'anything' }), undefined);
  assert.equal(parseProviders({ ...old, routers: ['nonsense'] }), undefined);
});

test('only a public address is looked up for the map of connections', () => {
  assert.equal(addressOf('/ip4/198.18.5.4/udp/4002/quic-v1/webtransport/certhash/uEi'), '198.18.5.4');
  assert.equal(addressOf('/dns4/89-36-231-48.k51qzi5.libp2p.direct/tcp/4003/tls/ws'), '89.36.231.48');
  for (const none of [
    '/ip4/192.168.1.4/tcp/4001/ws',
    '/ip4/10.0.0.1/tcp/1/ws',
    '/ip4/127.0.0.1/tcp/1/ws',
    '/dns4/node.example/tcp/443/tls/ws',
    '/ip4/999.1.1.1/tcp/1/ws',
    '/dns4/10-0-0-1.example/tcp/1/ws',
  ])
    assert.equal(addressOf(none), undefined, none);
  assert.equal(transportOf('/ip4/198.18.5.4/udp/4002/quic-v1/webtransport/certhash/uEi'), 'WebTransport');
  assert.equal(transportOf('/dns4/node.example/tcp/443/tls/ws'), 'WebSocket');
  // A relayed address starts with the relay's, which says nothing about where the peer is.
  const relayed = '/ip4/198.18.5.4/udp/4002/quic-v1/webtransport/p2p/12D3KooWRelay/p2p-circuit';
  assert.equal(addressOf(relayed + '/p2p/12D3KooWPeer'), undefined);
  assert.equal(transportOf(relayed + '/p2p/12D3KooWPeer'), 'Relay');
  assert.equal(addressOf(relayed + '/webrtc/p2p/12D3KooWPeer'), undefined);
  assert.equal(transportOf(relayed + '/webrtc/p2p/12D3KooWPeer'), 'WebRTC');
});

test('a chosen community changes an article only with edits its editors approved', async (t) => {
  const { origin, browser } = await openSite(t);
  const address = '12D3KooWGC8pj3dBzkJZLSjWPqQbLKH5bqCdCbLu8oYyBYTeKvJ1';
  const entry = async (post, passage, wording, standing) => ({ post, token: await version(passage, wording), writer: address, at: 1, standing, replies: 0 });
  const entries = [
    await entry('Qm1', 0, 'Tea is an approved infusion.', 'published'),
    await entry('Qm2', 1, 'A waiting proposal.', 'waiting'),
    await entry('Qm3', 2, 'An unreviewed post.', 'open'),
    { post: 'Qm4', token: 'H4sIA' + 'x'.repeat(60), writer: address, at: 1, standing: 'published', replies: 0 },
  ];
  const group = { address, title: 'Kitchen Table', description: 'Food.', rules: [], editors: {}, updatedAt: 1, approval: true, entries };
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(
    ([address, group]) => {
      localStorage.setItem('infinipedia:follows', JSON.stringify(['community-' + address]));
      localStorage.setItem('infinipedia:group:' + address, JSON.stringify({ checkedAt: Date.now(), group }));
    },
    [address, group],
  );
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const requests = [];
  page.on('request', (request) => requests.push(new URL(request.url()).hostname));
  await context.route('https://en.wikipedia.org/**', (route) =>
    route.fulfill({ json: { parse: { title: 'Tea', revid: 2, text: paragraphs.map((text) => `<p>${text}</p>`).join('') } } }),
  );
  await page.goto(origin + '#/wiki/Tea');
  await page.getByText('Tea is an approved infusion.', { exact: true }).waitFor();
  await page.getByText('AI draft. The writer says nobody has checked it yet.').waitFor();
  for (const text of paragraphs.slice(1)) await page.getByText(text, { exact: true }).waitFor();
  assert.equal(await page.getByText(/A waiting proposal|An unreviewed post/).count(), 0);

  await page.goto(origin + '#/groups');
  await page.getByText('Kitchen Table').first().waitFor();
  await page.getByLabel('Community address').fill('not an address');
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  await page.getByText(/A community address starts with 12D3KooW/).waitFor();
  // A copy checked a moment ago is enough. Reading and browsing contact no network service.
  const known = ['127.0.0.1', 'en.wikipedia.org'];
  assert.deepEqual(
    [...new Set(requests)].filter((host) => !known.includes(host)),
    [],
  );
});
