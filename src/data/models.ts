import data from './ai-models.json' with { type: 'json' };
import type { Source } from '../lib/source-text.ts';

export type Status = 'released' | 'partly released' | 'described' | 'not released';
type Fact = { summary: string; url: string; passage?: string };
export type Model = {
  slug: string;
  name: string;
  // The name people use in a question
  short: string;
  maker: string;
  released: string;
  wikipediaTitle: string;
  answer: string;
  license: { name: string; url: string; osiApproved: boolean };
  makerCallsIt: Source & { term: string; summary: string; heading: string; passage: string };
  otherReading: Source & { who: string; summary: string; heading: string; passage: string };
  restrictions: Fact;
  weights: { available: boolean; url: string };
  trainingData: Fact & { status: Status };
  trainingCode: Fact & { status: Status };
  uncertain: string[];
};

export const models = data.models as Model[];
export const definitions: Record<keyof typeof data.definitions, Fact> = data.definitions;
export const modelsAsOf = data.asOf;

// Three tests a reader can choose between. The first is the maker's own word and the other two are our reading of the
// facts on each page. Nobody has certified these results.
export const tests = {
  maker: ({ makerCallsIt: { term } }: Model) => ['open source', 'fully open'].includes(term),
  license: ({ license }: Model) => license.osiApproved,
  // The Open Source AI Definition asks for approved terms, the complete code and detailed information about the data.
  recipe: ({ license, trainingCode, trainingData }: Model) => license.osiApproved && trainingCode.status === 'released' && trainingData.status === 'released',
};
export type Test = keyof typeof tests;
