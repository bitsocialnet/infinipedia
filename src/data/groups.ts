// Planetary Desk publishes signed editions. Guides are included editorial work. Everyone else's groups arrive as signed
// editions or Bitsocial communities, never from this file.

import type { IssueId } from '../lib/issue';
import { addressPattern, type CommunityId } from '../lib/community/messages.ts';
export const isIssueId = (value: unknown): value is IssueId => typeof value === 'string' && /^edition-[a-zA-Z0-9_-]{43}$/.test(value);
export const isCommunityId = (value: unknown): value is CommunityId =>
  typeof value === 'string' && value.startsWith('community-') && addressPattern.test(value.slice(10));
export type GroupId = IssueId | CommunityId | 'baseline' | 'planetary' | 'guides';

export type Group = {
  id: GroupId;
  name: string;
  writer: 'import' | 'edition' | 'guide' | 'publisher' | 'community';
  description: string;
  // Used everywhere this group's version appears, so a version is recognisable at a glance.
  pigment: string;
};

export const groups: Record<GroupId, Group> = {
  guides: {
    id: 'guides',
    name: 'Infinipedia Guides',
    writer: 'guide',
    description: 'We rewrite the opening paragraph to explain a disagreement, cite the evidence and make clear where the weight of opinion lies.',
    pigment: '#1d6472',
  },
  planetary: {
    id: 'planetary',
    name: 'Planetary Desk',
    writer: 'edition',
    description:
      'We put two definitions of a planet side by side. Each lead gives the IAU classification, explains the geophysical reading and cites the sources for both.',
    pigment: '#315d91',
  },
  baseline: {
    id: 'baseline',
    name: 'Wikipedia baseline',
    writer: 'import',
    description: 'Live articles from English Wikipedia. You read this version whenever no group you follow covers an article.',
    pigment: '#5f6676',
  },
};

export const editorialGroupIds: GroupId[] = (Object.keys(groups) as GroupId[]).filter((id) => id !== 'baseline');

export const defaultFollows: GroupId[] = [];
