// Planetary Desk publishes signed editions. The other editorial groups are examples. In Infinipedia each would be a Bitsocial community
// with its own key, moderators and anti-spam challenges.

export type GroupId = 'baseline' | 'geoscience' | 'plain' | 'kepler' | 'oxfordian' | 'planetary';

export type Group = {
  id: GroupId;
  name: string;
  // Who writes: people, or an AI writer whose changes people review. AI-run groups declare it.
  writer: 'import' | 'people' | 'ai' | 'edition';
  description: string;
  editors?: number;
  // Used everywhere this group's version appears, so a version is recognisable at a glance.
  pigment: string;
};

export const groups: Record<GroupId, Group> = {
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
      'Every English Wikipedia article, imported from the public dump. Groups publish only the articles they change, and readers fall back to the baseline for the rest.',
    editors: 0,
    pigment: '#5f6676',
  },
  geoscience: {
    id: 'geoscience',
    name: 'Planetary Geoscience Circle',
    writer: 'people',
    description: 'Planetary scientists who use the geophysical definition of a planet: any body massive enough to pull itself into a round shape.',
    editors: 14,
    pigment: '#1f7a68',
  },
  plain: {
    id: 'plain',
    name: 'Plain Summaries',
    writer: 'ai',
    description: 'An open-weight AI model rewrites article leads in plain language. Two editors review each change before the group accepts it.',
    editors: 2,
    pigment: '#9a5f12',
  },
  kepler: {
    id: 'kepler',
    name: 'Kepler School Network',
    writer: 'people',
    description: 'Secondary-school science teachers keeping a version for their students. They mostly adopt revisions other groups have written.',
    editors: 37,
    pigment: '#a23b52',
  },
  oxfordian: {
    id: 'oxfordian',
    name: 'Oxfordian Reading Room',
    writer: 'people',
    description: 'Readers and independent researchers who think Edward de Vere, 17th Earl of Oxford, wrote the works attributed to Shakespeare.',
    editors: 9,
    pigment: '#6b3f8f',
  },
};

export const editorialGroupIds: GroupId[] = (Object.keys(groups) as GroupId[]).filter((id) => id !== 'baseline');

export const defaultFollows: GroupId[] = ['geoscience', 'plain', 'kepler'];
