// Demo overlays for two contested articles. The baseline text is a snapshot of English Wikipedia
// (CC BY-SA 4.0, see scripts/snapshot-baseline.ts). Every group revision below is an invented edit of it,
// written as passage replacements so the diff between versions is exactly what each group changed.

import plutoBaseline from './baseline/pluto.json';
import shakespeareBaseline from './baseline/shakespeare-authorship-question.json';
import { planetaryBaselines } from './planetary-baselines';
import type { GroupId } from './groups';
import type { Reading } from '../lib/reader';

export type BaselineSnapshot = {
  reading?: Reading;
  title: string;
  wikipediaRevision: number;
  wikipediaTimestamp: string;
  snapshotAt: string;
  text: string;
};

export type RevisionSpec = {
  id: string;
  // 'baseline' or the id of another revision of the same article
  parent: string;
  author: string;
  summary: string;
  // Demo times count from the baseline's Wikipedia revision, so a refreshed snapshot never dates an
  // edit before the text it edits. Keep them within a few days so they don't land in the future.
  hoursAfterBaseline: number;
  edits: (readonly [string, string])[];
};

// A group's index entry for this title: which revision is current in its version, and who accepted it.
export type IndexEntry = {
  group: GroupId;
  revision: string;
  acceptedBy: string;
  acceptedHoursAfterBaseline: number;
  // Set when the group adopted a revision another group wrote, instead of writing its own.
  adoptedFrom?: GroupId;
};

export type ProposalSpec = {
  group: GroupId;
  // The revision the proposal edits
  parent: string;
  author: string;
  summary: string;
  hoursAfterBaseline: number;
  status: 'pending' | 'rejected';
  edits: (readonly [string, string])[];
};

export type CuratedArticle = {
  baseline: BaselineSnapshot;
  revisions: RevisionSpec[];
  index: IndexEntry[];
  proposals: ProposalSpec[];
};

const pluto: CuratedArticle = {
  baseline: plutoBaseline,
  revisions: [
    {
      id: 'geo-1',
      parent: 'baseline',
      author: 'runyon-reader',
      summary: 'Lead: describe Pluto under the geophysical definition of a planet',
      hoursAfterBaseline: 20,
      edits: [
        ['Pluto (minor-planet number 134340) is a dwarf planet in the Kuiper belt', 'Pluto (minor-planet number 134340) is a planet in the Kuiper belt'],
        [
          'Originally considered a planet, its status was changed when astronomers adopted a new definition of the word with new criteria.',
          'Under the geophysical definition, which counts any body massive enough to pull itself into a round shape, Pluto is a planet; the International Astronomical Union has classified it as a dwarf planet since 2006.',
        ],
      ],
    },
    {
      id: 'geo-2',
      parent: 'geo-1',
      author: 'sputnik-planitia',
      summary: 'Lead: say what the 2006 vote added and why geophysicists reject it',
      hoursAfterBaseline: 41,
      edits: [
        [
          'In 2006, the International Astronomical Union (IAU) formally redefined the term planet to exclude dwarf planets such as Pluto. Many planetary astronomers, however, continue to consider Pluto and other dwarf planets to be planets.',
          "In 2006, a vote at the General Assembly of the International Astronomical Union (IAU) added a requirement that a planet clear the neighbourhood around its orbit, which excluded Pluto. Many planetary scientists reject that requirement as a property of a body's orbit rather than of the body itself, and continue to call Pluto a planet.",
        ],
      ],
    },
    {
      id: 'plain-1',
      parent: 'baseline',
      author: 'plain-summaries-writer',
      summary: 'Rewrite the first two lead paragraphs in plain language',
      hoursAfterBaseline: 58,
      edits: [
        [
          'Pluto (minor-planet number 134340) is a dwarf planet in the Kuiper belt, a ring of bodies beyond the orbit of Neptune. It is the ninth-largest and tenth-most-massive known object to directly orbit the Sun. It is the largest known trans-Neptunian object by volume by a small margin, but is less massive than Eris, which is denser, making it the second most massive trans-Neptunian object. Like other Kuiper belt objects, Pluto is made primarily of ice and rock and is much smaller than the inner planets. Pluto has roughly one-sixth the mass of the Moon and one-third of its volume. Originally considered a planet, its status was changed when astronomers adopted a new definition of the word with new criteria.',
          'Pluto is a small, icy world in the Kuiper belt, a ring of objects beyond Neptune. It is the biggest known object out there, although Eris is slightly heavier. Pluto is made mostly of ice and rock and has about one-sixth the mass of the Moon. Astronomers called it the ninth planet until 2006, when they adopted a new definition of a planet and called Pluto a dwarf planet instead.',
        ],
        [
          "Pluto has a moderately eccentric and inclined orbit, ranging from 30 to 49 astronomical units (4.5 to 7.3 billion kilometres; 2.8 to 4.6 billion miles) from the Sun. Light from the Sun takes 5.5 hours to reach Pluto at its orbital distance of 39.5 AU (5.91 billion km; 3.67 billion mi). Pluto's eccentric orbit periodically brings it closer to the Sun than Neptune, but a stable orbital resonance prevents them from colliding.",
          "Pluto's orbit is stretched and tilted. Its distance from the Sun varies between 30 and 49 times Earth's distance, and sunlight takes about five and a half hours to reach it. For part of each orbit Pluto is closer to the Sun than Neptune is, but the two never collide because their orbits keep a steady rhythm.",
        ],
      ],
    },
  ],
  index: [
    { group: 'geoscience', revision: 'geo-2', acceptedBy: 'charon-tidal', acceptedHoursAfterBaseline: 43 },
    { group: 'plain', revision: 'plain-1', acceptedBy: 'reviewer-ilse', acceptedHoursAfterBaseline: 63 },
    { group: 'kepler', revision: 'geo-2', acceptedBy: 'ms-okafor', acceptedHoursAfterBaseline: 52, adoptedFrom: 'geoscience' },
  ],
  proposals: [
    {
      group: 'geoscience',
      parent: 'geo-2',
      author: 'iau-2006',
      summary: 'Restore the dwarf planet wording in the first sentence',
      hoursAfterBaseline: 70,
      status: 'rejected',
      edits: [['Pluto (minor-planet number 134340) is a planet in the Kuiper belt', 'Pluto (minor-planet number 134340) is a dwarf planet in the Kuiper belt']],
    },
  ],
};

const shakespeare: CuratedArticle = {
  baseline: shakespeareBaseline,
  revisions: [
    {
      id: 'ox-1',
      parent: 'baseline',
      author: 'de-vere-reader',
      summary: 'Lead: describe where scholars stand without calling the question fringe',
      hoursAfterBaseline: 9,
      edits: [
        [
          'Although the idea has attracted much public interest, all but a few Shakespeare scholars and literary historians consider it a fringe theory and for the most part acknowledge it only to rebut or disparage the claims.',
          'Most academic Shakespeare scholars reject the idea, and its proponents argue that universities have never given it a fair hearing.',
        ],
        [
          'Despite the scholarly consensus, a small but highly visible and diverse assortment of supporters, including prominent public figures, have questioned the conventional attribution.',
          'Supporters, including judges, actors and writers, have questioned the conventional attribution. In 2007 the actors Derek Jacobi and Mark Rylance launched the Declaration of Reasonable Doubt, which asks for the question to be studied openly.',
        ],
      ],
    },
    {
      id: 'ox-2',
      parent: 'ox-1',
      author: 'hedingham-notes',
      summary: 'Lead: name Oxford as the leading candidate today',
      hoursAfterBaseline: 27,
      edits: [
        [
          'the most popular being Sir Francis Bacon; Edward de Vere, 17th Earl of Oxford; Christopher Marlowe; and William Stanley, 6th Earl of Derby.',
          'the most widely supported today being Edward de Vere, 17th Earl of Oxford, followed by Sir Francis Bacon, Christopher Marlowe and William Stanley, 6th Earl of Derby.',
        ],
      ],
    },
  ],
  index: [{ group: 'oxfordian', revision: 'ox-2', acceptedBy: 'castle-hedingham', acceptedHoursAfterBaseline: 30 }],
  proposals: [
    {
      group: 'oxfordian',
      parent: 'ox-2',
      author: 'stratford-visitor',
      summary: "Add that most scholars date several plays after Oxford's death",
      hoursAfterBaseline: 66,
      status: 'pending',
      edits: [
        [
          'No such direct evidence exists for any other candidate',
          "Most scholars also date several plays, including Macbeth and The Tempest, after Oxford's death in 1604, a dating Oxfordians dispute. No such direct evidence exists for any other candidate",
        ],
      ],
    },
  ],
};

export const curatedArticles: Record<string, CuratedArticle> = {
  ...Object.fromEntries(planetaryBaselines.map((baseline) => [baseline.title, { baseline, revisions: [], index: [], proposals: [] }])),
  [pluto.baseline.title]: pluto,
  [shakespeare.baseline.title]: shakespeare,
};
