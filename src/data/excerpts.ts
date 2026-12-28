// Saved Wikipedia excerpts that Planetary Desk's signed index edits (CC BY-SA 4.0, see scripts/snapshot-baseline.ts).
// Readers get the current article. These stand in when Wikipedia is out of reach.
import type { Reading } from '../lib/reader';
import { planetaryBaselines } from './planetary-baselines';

export type BaselineSnapshot = {
  reading?: Reading;
  title: string;
  wikipediaRevision: number;
  wikipediaTimestamp: string;
  snapshotAt: string;
  text: string;
};

const excerpts = new Map<string, BaselineSnapshot>(planetaryBaselines.map((baseline) => [baseline.title, baseline]));
export const excerptFor = (title: string) => excerpts.get(title);
