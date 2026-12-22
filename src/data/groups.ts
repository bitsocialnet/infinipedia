// Planetary Desk publishes signed editions. Guides are included editorial work. The remaining groups are examples.

import type { IssueId } from '../lib/issue';
export const isIssueId = (value: unknown): value is IssueId => typeof value === 'string' && /^edition-[a-zA-Z0-9_-]{43}$/.test(value);
export type GroupId = IssueId | 'baseline' | 'geoscience' | 'plain' | 'kepler' | 'oxfordian' | 'planetary' | 'guides';

export type Group = {
  id: GroupId;
  name: string;
  // Who writes: people, or an AI writer whose changes people review. AI-run groups declare it.
  writer: 'import' | 'people' | 'ai' | 'edition' | 'guide' | 'publisher';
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
    description:
      'Live articles from English Wikipedia and pinned excerpts for the example editions. Readers fall back to this version whenever no chosen group covers an article.',
    pigment: '#5f6676',
  },
  geoscience: {
    id: 'geoscience',
    name: 'Planetary Geoscience Circle',
    writer: 'people',
    description: 'Planetary scientists who use the geophysical definition of a planet: any body massive enough to pull itself into a round shape.',
    pigment: '#1f7a68',
  },
  plain: {
    id: 'plain',
    name: 'Plain Summaries',
    writer: 'ai',
    description: 'An open-weight AI model rewrites article leads in plain language. Two editors review each change before the group accepts it.',
    pigment: '#9a5f12',
  },
  kepler: {
    id: 'kepler',
    name: 'Kepler School Network',
    writer: 'people',
    description: 'Secondary-school science teachers keeping a version for their students. They mostly adopt revisions other groups have written.',
    pigment: '#a23b52',
  },
  oxfordian: {
    id: 'oxfordian',
    name: 'Oxfordian Reading Room',
    writer: 'people',
    description: 'Readers and independent researchers who think Edward de Vere, 17th Earl of Oxford, wrote the works attributed to Shakespeare.',
    pigment: '#6b3f8f',
  },
};

export const editorialGroupIds: GroupId[] = (Object.keys(groups) as GroupId[]).filter((id) => id !== 'baseline');

export const defaultFollows: GroupId[] = [];
