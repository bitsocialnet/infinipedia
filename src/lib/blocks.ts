// Article bodies are plain text: one block per paragraph, blocks separated by blank lines, and headings
// written the way Wikipedia plain-text extracts write them ("== History ==", "=== Discovery ===").
// It is the simplest format that diffs well; the real format is an open question (see open-questions.md).

export type Block = { kind: 'heading'; level: 2 | 3 | 4; text: string } | { kind: 'paragraph'; text: string };

const headingPattern = /^(={2,4})\s*(.+?)\s*\1$/;

export function parseBlocks(body: string): Block[] {
  return body
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line): Block => {
      const heading = headingPattern.exec(line);
      if (heading) return { kind: 'heading', level: heading[1].length as 2 | 3 | 4, text: heading[2] };
      return { kind: 'paragraph', text: line };
    });
}

// Compared as strings so a heading and a paragraph with the same words never count as equal.
export const blockKey = (block: Block) => (block.kind === 'heading' ? `${'='.repeat(block.level)} ${block.text}` : block.text);

export function normalizeExtract(extract: string) {
  return extract
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n\n');
}
