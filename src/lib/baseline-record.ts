type ImportedText = { title: string; text: string; wikipediaRevision: number; wikipediaTimestamp: string };

export function baselineRecord(baseline: ImportedText) {
  return {
    title: baseline.title,
    body: baseline.text,
    parent: null,
    author: 'baseline-import',
    summary: `Imported from English Wikipedia revision ${baseline.wikipediaRevision}`,
    createdAt: baseline.wikipediaTimestamp,
    wikipediaRevision: baseline.wikipediaRevision,
  };
}
