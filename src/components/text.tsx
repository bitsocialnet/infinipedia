import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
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
const mostlyKept = (parts: WordPart[], before: string) => countWords(parts, 'removed') / before.split(/\s+/).length <= rewriteShare;

// A block shown as the change from `before` to `after`. A rewritten block is shown whole instead.
export function DiffBlock({ before, after }: { before?: Block; after?: Block }) {
  if (before && after) {
    const parts = wordDiff(before.text, after.text);
    if (mostlyKept(parts, before.text))
      return (
        <Shaped block={after}>
          <DiffParts parts={parts} />
        </Shaped>
      );
  }
  return (
    <>
      {before && (
        <Shaped block={before}>
          <Marked text={before.text} change='removed' />
        </Shaped>
      )}
      {after && (
        <Shaped block={after}>
          <Marked text={after.text} change='added' />
        </Shaped>
      )}
    </>
  );
}

// The same change as two columns, each with only its own words marked. Text that was rewritten needs no marks.
export function DiffPair({ before, after, names }: { before?: Block; after?: Block; names: [string, string] }) {
  const { t } = useTranslation();
  const parts = before && after ? wordDiff(before.text, after.text) : undefined;
  const marked = parts && mostlyKept(parts, before!.text);
  const side = (block: Block | undefined, other: 'removed' | 'added', name: string) => (
    <div className='pair-side' data-name={name}>
      {!block ? (
        <p className='pair-empty'>{t('not_in_this_text')}</p>
      ) : marked ? (
        <Shaped block={block}>
          <DiffParts parts={parts!.filter(({ change }) => change !== other)} />
        </Shaped>
      ) : (
        <BlockText block={block} />
      )}
    </div>
  );
  return (
    <div className='pair'>
      {side(before, 'added', names[0])}
      {side(after, 'removed', names[1])}
    </div>
  );
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(document.documentElement.lang, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
