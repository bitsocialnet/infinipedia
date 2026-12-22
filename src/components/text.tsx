import type { CSSProperties, ReactNode } from 'react';
import { pigment } from '../lib/catalog';
import type { GroupId } from '../data/groups';
import { countWords, wordDiff, type WordPart } from '../lib/align';
import type { Block } from '../lib/blocks';

export function BlockText({ block, lang }: { block: Block; lang?: string }) {
  if (block.kind === 'paragraph') return <p lang={lang}>{block.text}</p>;
  const Heading = block.level === 2 ? 'h2' : block.level === 3 ? 'h3' : 'h4';
  return <Heading lang={lang}>{block.text}</Heading>;
}

// Whitespace around a change stays outside the mark, so a struck word doesn't strike the space after it.
function Marked({ text, change }: { text: string; change: 'removed' | 'added' }) {
  const [, lead, core, trail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!;
  const Mark = change === 'removed' ? 'del' : 'ins';
  return (
    <>
      {lead}
      {core && <Mark>{core}</Mark>}
      {trail}
    </>
  );
}

export function DiffParts({ parts }: { parts: WordPart[] }) {
  return parts.map((part, index) => {
    if (part.change === 'same') return <span key={index}>{part.text}</span>;
    // Old and new wording that meet without whitespace would read as one word.
    const next = parts[index + 1];
    const gap = part.change === 'removed' && next?.change === 'added' && !/\s$/.test(part.text) && !/^\s/.test(next.text);
    return (
      <span key={index}>
        <Marked text={part.text} change={part.change} />
        {gap && ' '}
      </span>
    );
  });
}

function Shaped({ block, children }: { block: Block; children: ReactNode }) {
  if (block.kind === 'paragraph') return <p>{children}</p>;
  const Heading = block.level === 2 ? 'h2' : block.level === 3 ? 'h3' : 'h4';
  return <Heading>{children}</Heading>;
}

// Past this share of changed words a word-by-word diff is harder to read than the two texts.
const rewriteShare = 0.5;

// A block shown as the change from `before` to `after`. A rewritten block is shown whole instead: in
// `gloss` mode only the new text, since the reader has the old one right above it.
export function DiffBlock({ before, after, mode = 'compare' }: { before?: Block; after?: Block; mode?: 'compare' | 'gloss' }) {
  if (before && after) {
    const parts = wordDiff(before.text, after.text);
    const words = before.text.split(/\s+/).length;
    if (countWords(parts, 'removed') / words <= rewriteShare) {
      return (
        <Shaped block={after}>
          <DiffParts parts={parts} />
        </Shaped>
      );
    }
    if (mode === 'gloss') return <Shaped block={after}>{after.text}</Shaped>;
    return (
      <>
        <Shaped block={before}>
          <Marked text={before.text} change='removed' />
        </Shaped>
        <Shaped block={after}>
          <Marked text={after.text} change='added' />
        </Shaped>
      </>
    );
  }
  const only = (after ?? before)!;
  return (
    <Shaped block={only}>
      <Marked text={only.text} change={after ? 'added' : 'removed'} />
    </Shaped>
  );
}

// One pigment stripe per group, so a version published by two groups shows both.
export function Stripes({ ids }: { ids: GroupId[] }) {
  return (
    <span className='stripes' aria-hidden='true'>
      {ids.map((id) => (
        <span key={id} style={{ '--pigment': pigment(id) } as CSSProperties} />
      ))}
    </span>
  );
}

export const pigmentVars = (left: GroupId, right: GroupId) => ({ '--left': pigment(left), '--right': pigment(right) }) as CSSProperties;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(document.documentElement.lang, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
