import { guides } from './guides.ts';
import { definitions, models } from './models.ts';

export type Cited = { where: string; url: string; passage: string };

// Every phrase the site asks a reader to rely on, with the page that shows it.
export function citedSources(): Cited[] {
  const all = [
    ...guides.flatMap(({ slug, sides }) => sides.map(({ source }) => ({ where: slug, ...source }))),
    ...models.flatMap((model) =>
      [model.makerCallsIt, model.otherReading, model.restrictions, model.trainingData, model.trainingCode].map(({ url, passage }) => ({
        where: model.slug,
        url,
        passage,
      })),
    ),
    ...Object.entries(definitions).map(([where, { url, passage }]) => ({ where, url, passage })),
  ];
  return all.flatMap(({ where, url, passage }) => (passage ? [{ where, url, passage }] : []));
}
