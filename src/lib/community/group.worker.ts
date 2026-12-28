// Everything that talks to a group runs here: pkc-js is large, and the reader's Bitsocial key must stay off the page.
import './worker-globals.ts';
import PKC from '@pkcprotocol/pkc-js';
import { unlock } from '../accounts/vault.ts';
import { readPassage } from '../passage.ts';
import { articleLink, linkedArticle, postToken } from './post.ts';
import { peersOf } from './peers.ts';
import type { Answer, Ask, Entry, FromWorker, GroupRecord, Problem, Reply, Role, Topic, ToWorker } from './messages.ts';
import type { Providers } from './providers.ts';

type Client = Awaited<ReturnType<typeof PKC>>;
type Community = Awaited<ReturnType<Client['getCommunity']>>;
type Post = Awaited<ReturnType<Client['createComment']>>;
type Listed = NonNullable<Community['posts']['pages'][string]>['comments'][number];

const maxPages = 6;
const maxEntries = 300;
// Our own form allows 8,000 characters. A post from another app can be longer.
const maxText = 10_000;
const send = (message: FromWorker) => self.postMessage(message);
const answers = new Map<number, (reply: string) => void>();
const running = new Map<number, AbortController>();

class Failure extends Error {
  readonly problem: Problem;
  constructor(problem: Problem, detail = '') {
    super(detail);
    this.problem = problem;
  }
}

type Way = 'peers' | 'services';
const connections = new Map<Way, { key: string; client: Promise<Client> }>();
function connect(way: Way, { routers, gateways, pubsub }: Providers) {
  const key = JSON.stringify(way === 'peers' ? routers : [gateways, pubsub]);
  const open = connections.get(way);
  if (open?.key === key) return open.client;
  close(way);
  const client = PKC({
    ...(way === 'peers'
      ? { libp2pJsClientsOptions: [{ key: 'libp2pjs' }], httpRoutersOptions: routers, ipfsGatewayUrls: [], pubsubKuboRpcClientsOptions: [] }
      : { ipfsGatewayUrls: gateways, pubsubKuboRpcClientsOptions: pubsub, httpRoutersOptions: [] }),
    kuboRpcClientsOptions: [],
    nameResolvers: [],
    resolveAuthorNames: false,
    validatePages: true,
    noData: true,
  }).then((pkc) => {
    // Raw provider messages stay here. The page gets one of the problems above.
    pkc.on('error', () => {});
    return pkc;
  });
  connections.set(way, { key, client });
  client.catch(() => connections.delete(way));
  return client;
}

// Peers get this long to open a group before the services are tried, and the services then keep the job for a while.
const patience = 12_000;
const retryPeers = 5 * 60_000;
let peersFailed = -Infinity;
const wayOf = ({ route }: Providers): Way => (route === 'services' || (route === 'both' && performance.now() - peersFailed < retryPeers) ? 'services' : 'peers');

function close(way: Way) {
  const open = connections.get(way);
  connections.delete(way);
  void open?.client.then((client) => client.destroy()).catch(() => {});
}

// Reads that peers can't finish start again with the services. A post must not be sent twice, so for one the work ends
// once a client has opened the group.
async function reach<T>(address: string, providers: Providers, signal: AbortSignal, work: (client: Client, community: Community) => Promise<T>) {
  const attempt = async (way: Way, ms: number) => {
    const client = await limited(connect(way, providers), ms, signal);
    return work(client, await limited(client.getCommunity({ address }), ms, signal));
  };
  const way = wayOf(providers);
  if (way === 'services' || providers.route === 'peers') return attempt(way, 45_000);
  try {
    return await attempt('peers', patience);
  } catch (error) {
    if (signal.aborted) throw error;
    const done = await attempt('services', 45_000);
    peersFailed = performance.now();
    return done;
  }
}

function limited<T>(work: Promise<T>, ms: number, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const stop = () => reject(new Failure('offline'));
    const timer = setTimeout(stop, ms);
    signal.addEventListener('abort', stop, { once: true });
    work.then(resolve, () => reject(new Failure('offline'))).finally(() => clearTimeout(timer));
  });
}

async function listed(community: Community, signal: AbortSignal) {
  const found = new Map<string, Listed>();
  const add = (page?: { comments: Listed[] }) => page?.comments.forEach((comment) => found.set(comment.cid, comment));
  const { posts } = community;
  const preloaded = Object.values(posts.pages).find((page) => page?.comments.length);
  let next = posts.pageCids.new;
  if (!next) {
    add(preloaded);
    next = preloaded?.nextCid as string;
  }
  for (let page = 0; next && page < maxPages; page++) {
    const current = await limited(posts.getPage({ cid: next }), 20_000, signal);
    add(current);
    next = current.nextCid as string;
  }
  return [...found.values()];
}

async function queued(community: Community, signal: AbortSignal) {
  const cid = community.modQueue.pageCids.pendingApproval;
  if (!cid) return [];
  // A missing queue must not hide what the group has already published.
  return limited(community.modQueue.getPage({ cid }), 20_000, signal).then(
    (page) => page.comments,
    () => [],
  );
}

type Read = {
  cid: string;
  title?: string;
  content?: string;
  link?: string;
  timestamp: number;
  author: { address: string; displayName?: string };
  replyCount?: number;
  lastReplyTimestamp?: number;
  raw: { comment: { content?: string } };
};
const shared = ({ cid, author, timestamp, replyCount = 0 }: Read, standing: Entry['standing']) => ({
  post: cid,
  writer: author.address,
  writerName: author.displayName,
  at: timestamp,
  standing,
  replies: replyCount,
});

function topic(comment: Read, standing: Entry['standing']): Topic | undefined {
  const article = linkedArticle(comment.link);
  const title = comment.title?.trim();
  if (article && title) return { ...shared(comment, standing), article, title, text: (comment.content ?? '').slice(0, maxText), lastReplyAt: comment.lastReplyTimestamp };
}

async function entry(comment: Read, standing: Entry['standing']): Promise<Entry | undefined> {
  // A discussion can quote a link to an edit without suggesting it. A writer can change a post after an editor approved
  // it, so only the text it was first signed with counts.
  const token = linkedArticle(comment.link) ? undefined : postToken(comment.raw.comment.content);
  if (!token) return;
  try {
    const { original, edits } = await readPassage(token);
    return { ...shared(comment, standing), token, article: original.title, reason: edits.at(-1)!.reason };
  } catch {
    return;
  }
}

async function readGroup(community: Community, signal: AbortSignal): Promise<GroupRecord> {
  const editors = Object.fromEntries(Object.entries(community.roles ?? {}).flatMap(([who, value]) => (value ? [[who, value.role as Role]] : [])));
  const [posts, waiting] = await Promise.all([listed(community, signal), queued(community, signal)]);
  const read: [Read, Entry['standing']][] = [
    ...waiting.map((comment): [Read, Entry['standing']] => [comment, 'waiting']),
    ...posts
      .filter((comment) => !comment.removed && !comment.deleted && comment.approved !== false)
      .map((comment): [Read, Entry['standing']] => [comment, comment.approved || comment.author.address in editors ? 'published' : 'open']),
  ];
  const newest = <T extends { at: number }>(items: (T | undefined)[]) =>
    items
      .filter((item) => item !== undefined)
      .sort((a, b) => b.at - a.at)
      .slice(0, maxEntries);
  return {
    address: community.address,
    title: community.title?.trim().slice(0, 80) || community.address.slice(0, 12) + '…',
    description: community.description?.trim().slice(0, 1200) ?? '',
    rules: (community.rules ?? []).slice(0, 20),
    editors,
    updatedAt: community.updatedAt ?? 0,
    approval: (community.challenges ?? []).some((challenge) => challenge.pendingApproval),
    entries: newest(await Promise.all(read.map((item) => entry(...item)))),
    topics: newest(read.map((item) => topic(...item))),
  };
}

async function readThread(client: Client, community: Community, cid: string, signal: AbortSignal): Promise<Reply[]> {
  const post = await limited(client.getComment({ cid }), 45_000, signal);
  const replies: Reply[] = [];
  const seen = new Set<string>();
  type Page = { comments: Listed[]; nextCid?: string };
  function add(page: Page | undefined, depth: number) {
    for (const comment of page?.comments ?? []) {
      if (seen.has(comment.cid) || comment.approved === false) continue;
      seen.add(comment.cid);
      const removed = !!(comment.removed || comment.deleted);
      replies.push({
        cid: comment.cid,
        writer: comment.author.address,
        writerName: comment.author.displayName,
        at: comment.timestamp,
        content: removed ? '' : (comment.content ?? ''),
        depth: Math.min(depth, 4),
        role: community.roles?.[comment.author.address]?.role as Role | undefined,
        removed,
      });
      const nested = comment.replies as unknown as { pages?: Record<string, Page | undefined> } | undefined;
      add(
        Object.values(nested?.pages ?? {}).find((entry) => entry?.comments.length),
        depth + 1,
      );
    }
  }
  try {
    // A post still waiting for approval has no update, so there is nothing to wait for.
    await limited(
      new Promise<void>((resolve) => {
        post.on('error', () => {});
        post.on('update', () => {
          if (post.updatedAt) resolve();
        });
        void post.update();
      }),
      25_000,
      signal,
    );
    const { pages, pageCids } = post.replies;
    add(Object.values(pages).find((page) => page?.comments.length) as Page | undefined, 0);
    let next = pageCids.new ?? (Object.values(pages).find((page) => page?.comments.length)?.nextCid as string | undefined);
    for (let page = 0; next && page < maxPages; page++) {
      const current = await limited(post.replies.getPage({ cid: next }), 20_000, signal);
      add(current as Page, 0);
      next = current.nextCid as string;
    }
  } finally {
    void post.stop().catch(() => {});
  }
  return replies;
}

type Publication = Pick<Post, 'publish' | 'stop' | 'publishChallengeAnswers'> & {
  on(
    event: 'challenge',
    listener: (message: { challenges?: Record<string, { type: string; challenge: string }> | { type: string; challenge: string }[] }) => void,
  ): unknown;
  on(
    event: 'challengeverification',
    listener: (message: { challengeSuccess?: boolean; reason?: string; challengeErrors?: Record<string, string | undefined> }) => void,
  ): unknown;
  on(event: 'error', listener: () => void): unknown;
};

function publish(id: number, publication: Publication, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    // Without a verdict the post may still have arrived. Never report that as a refusal.
    const timer = setTimeout(() => reject(new Failure('unconfirmed')), 180_000);
    const finish = (error?: Failure) => {
      clearTimeout(timer);
      answers.delete(id);
      if (error) reject(error);
      else resolve();
    };
    signal.addEventListener('abort', () => finish(new Failure('unconfirmed')), { once: true });
    publication.on('error', () => {});
    publication.on('challengeverification', ({ challengeSuccess, reason, challengeErrors }) => {
      if (challengeSuccess) return finish();
      finish(new Failure('refused', (reason ?? Object.values(challengeErrors ?? {}).find(Boolean) ?? '').slice(0, 300)));
    });
    publication.on('challenge', ({ challenges }) => {
      const asked = Object.entries(challenges ?? {});
      const [index, item] = asked[0] ?? [];
      const image = item?.type.startsWith('image/');
      if (asked.length !== 1 || !item || !index || (!image && item.type !== 'text/plain') || item.challenge.length > 500_000) return finish(new Failure('unsupported'));
      answers.set(id, (reply) => {
        answers.delete(id);
        // A group can skip a rule for this writer, so an index is not always zero.
        publication.publishChallengeAnswers({ challengeAnswers: { [index]: reply } }).catch(() => finish(new Failure('unconfirmed')));
      });
      send({ id, question: image ? { kind: 'image', value: `data:${item.type};base64,${item.challenge}` } : { kind: 'text', value: item.challenge } });
    });
    publication.publish().catch(() => finish(new Failure('offline')));
  }).finally(() => void publication.stop().catch(() => {}));
}

async function perform(id: number, ask: Ask, providers: Providers, signal: AbortSignal): Promise<Answer> {
  // A route the reader turned off must not keep its connections open.
  if (providers.route !== 'both') close(providers.route === 'peers' ? 'services' : 'peers');
  if (ask.type === 'network') {
    const via = wayOf(providers);
    const client = via === 'peers' ? connect(via, providers) : connections.get('peers')?.client;
    return { network: { via, peers: client ? peersOf(await client) : [] } };
  }
  if (ask.type === 'group') return { group: await reach(ask.address, providers, signal, (_, community) => readGroup(community, signal)) };
  if (ask.type === 'thread') return { replies: await reach(ask.address, providers, signal, (client, community) => readThread(client, community, ask.post, signal)) };
  const client = await reach(ask.address, providers, signal, async (opened) => opened);
  const { account, seed } = await unlock(ask.account).catch(() => {
    throw new Failure('account');
  });
  const signer = await client.createSigner({ type: 'ed25519', privateKey: seed });
  const to = { communityAddress: ask.address, signer };
  if (ask.type === 'decide') {
    const commentModeration = { approved: ask.approved, ...(ask.reason ? { reason: ask.reason } : {}) };
    await publish(id, (await client.createCommentModeration({ ...to, commentCid: ask.post, commentModeration })) as unknown as Publication, signal);
    return { receipt: { status: 'live' } };
  }
  if (ask.type === 'remove') {
    const removal = ask.own
      ? await client.createCommentEdit({ ...to, commentCid: ask.post, deleted: true })
      : await client.createCommentModeration({ ...to, commentCid: ask.post, commentModeration: { removed: true } });
    await publish(id, removal as unknown as Publication, signal);
    return { receipt: { status: 'live' } };
  }
  const author = account.name ? { displayName: account.name } : {};
  const comment = await client.createComment(
    ask.type === 'reply'
      ? { ...to, author, content: ask.content, postCid: ask.post, parentCid: ask.parent }
      : { ...to, author, title: ask.title, content: ask.content, ...(ask.article ? { link: articleLink(ask.article) } : {}) },
  );
  await publish(id, comment as unknown as Publication, signal);
  return { receipt: { status: comment.pendingApproval ? 'waiting' : 'live', cid: comment.cid } };
}

self.onmessage = async ({ data }: MessageEvent<ToWorker>) => {
  const { id } = data;
  if ('reply' in data) return answers.get(id)?.(data.reply);
  if ('cancel' in data) return running.get(id)?.abort();
  const controller = new AbortController();
  running.set(id, controller);
  try {
    send({ id, answer: await perform(id, data.ask, data.providers, controller.signal) });
  } catch (error) {
    send({ id, answer: error instanceof Failure ? { problem: error.problem, detail: error.message } : { problem: 'offline' } });
  } finally {
    running.delete(id);
  }
};
