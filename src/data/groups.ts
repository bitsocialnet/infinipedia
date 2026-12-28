// Who writes a point of view. Planetary Desk publishes signed editions. Both sides, and the views on either side of a
// question, are included editorial work. Everyone else's arrive as signed editions or Bitsocial communities, never from this file.

import type { IssueId } from '../lib/issue';
import { addressPattern, type CommunityId } from '../lib/community/messages.ts';
export const isIssueId = (value: unknown): value is IssueId => typeof value === 'string' && /^edition-[a-zA-Z0-9_-]{43}$/.test(value);
export const isCommunityId = (value: unknown): value is CommunityId =>
  typeof value === 'string' && value.startsWith('community-') && addressPattern.test(value.slice(10));
// An edit the reader wrote or saved.
export type SavedId = `saved-${string}`;
export const isSavedId = (value: unknown): value is SavedId => typeof value === 'string' && /^saved-b[a-z2-7]{58}$/.test(value);
// The two sides of a disputed article. Their names depend on the article, so they are never a reader's default.
export const sideIds = ['side-1', 'side-2'] as const;
export type GroupId = IssueId | CommunityId | SavedId | 'baseline' | 'planetary' | 'guides' | (typeof sideIds)[number];

export type Group = {
  id: GroupId;
  name: string;
  writer: 'import' | 'edition' | 'guide' | 'publisher' | 'community';
  description: string;
};

const side = (id: GroupId): Group => ({ id, name: 'Infinipedia', writer: 'guide', description: '' });

export const groups: Record<GroupId, Group> = {
  'side-1': side('side-1'),
  'side-2': side('side-2'),
  guides: {
    id: 'guides',
    name: 'Both sides',
    writer: 'guide',
    description: 'Openings by Infinipedia, written with AI, that explain what people disagree about and where most experts stand.',
  },
  planetary: {
    id: 'planetary',
    name: 'Planetary Desk',
    writer: 'edition',
    description: 'Pluto, Ceres and Eris as planets, because they are round. Written with AI.',
  },
  baseline: {
    id: 'baseline',
    name: 'Wikipedia',
    writer: 'import',
    description: 'The article as it is on Wikipedia.',
  },
};

export const editorialGroupIds: GroupId[] = ['guides', 'planetary'];

export const defaultFollows: GroupId[] = [];
