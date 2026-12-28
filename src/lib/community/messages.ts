import type { Providers } from './providers';

export type CommunityId = `community-${string}`;
export type Role = 'owner' | 'admin' | 'moderator';

// published: a group editor approved it or wrote it. waiting: in the group's queue. open: live in a group without
// approval, so it appears on the group's page but never replaces what a follower reads.
export type Standing = 'published' | 'waiting' | 'open';
type Post = { post: string; writer: string; writerName?: string; at: number; standing: Standing; replies: number };
// A suggested edit. The article and reason are missing from copies saved before discussions existed.
export type Entry = Post & { token: string; article?: string; reason?: string };
// A discussion about an article, which its link names. It never changes what anyone reads there.
export type Topic = Post & { article: string; title: string; text: string; lastReplyAt?: number };
export type Reply = { cid: string; writer: string; writerName?: string; at: number; content: string; depth: number; role?: Role; removed: boolean };
export type GroupRecord = {
  address: string;
  title: string;
  description: string;
  rules: string[];
  editors: Record<string, Role>;
  updatedAt: number;
  // Whether a post by someone who is not an editor waits for approval.
  approval: boolean;
  entries: Entry[];
  topics: Topic[];
};

export type Place = { lat: number; lon: number; name: string };
export type Peer = { id: string; transport: string; since: number; place?: Place };
// via: how this visit reaches groups. Services means the reader chose them, or no peer answered.
export type Network = { via: 'peers' | 'services'; peers: Peer[] };

export type Ask =
  | { type: 'network' }
  | { type: 'group'; address: string }
  | { type: 'thread'; address: string; post: string }
  | { type: 'propose'; address: string; title: string; content: string; article?: string; account: string }
  | { type: 'reply'; address: string; post: string; parent: string; content: string; account: string }
  | { type: 'decide'; address: string; post: string; approved: boolean; reason: string; account: string }
  | { type: 'remove'; address: string; post: string; own: boolean; account: string };

export type Question = { kind: 'text' | 'image'; value: string };
export type Problem = 'offline' | 'refused' | 'unsupported' | 'unconfirmed' | 'account' | 'missing';
export type Answer = {
  group?: GroupRecord;
  replies?: Reply[];
  network?: Network;
  receipt?: { status: 'live' | 'waiting'; cid?: string };
  problem?: Problem;
  detail?: string;
};

export type ToWorker = { id: number; ask: Ask; providers: Providers } | { id: number; reply: string } | { id: number; cancel: true };
export type FromWorker = { id: number; question: Question } | { id: number; answer: Answer };

export const addressPattern = /^12D3Koo[1-9A-HJ-NP-Za-km-z]{45}$/;
