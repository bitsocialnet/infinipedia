import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { groups, type GroupId } from '../data/groups';
import { compareBlocks, countWords, wordDiff } from '../lib/align';
import { versionFor, versionLabel, type Article, type Version } from '../lib/article';
import type { Block } from '../lib/blocks';
import { EditionSources } from './edition-sources';
import { PlutoSources } from './pluto-sources';
import { BlockText, DiffBlock, pigmentVars, Stripes } from './text';
import { pathForTitle } from '../lib/article';

const groupName = (id: GroupId) => groups[id].name;

function wordsChanged(left: Block[], right: Block[]) {
  let removed = 0;
  let added = 0;
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const parts = wordDiff(left[index]?.text ?? '', right[index]?.text ?? '');
    removed += countWords(parts, 'removed');
    added += countWords(parts, 'added');
  }
  return { removed, added };
}

export function CompareView({ article, group }: { article: Article; group: GroupId }) {
  const [params, setParams] = useSearchParams();
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  if (article.versions.length === 1) {
    return (
      <div className='compare-empty'>
        <p>Only the Wikipedia version of {article.title} is available here. Choose a paragraph, cite a source and share the changes side by side.</p>
        <Link to={'/wiki/' + pathForTitle(article.title) + (params.get('full') === '1' ? '?full=1&edit=1' : '?edit=1')}>Write a version</Link>
      </div>
    );
  }

  const pick = (key: 'a' | 'b', fallback: GroupId): Version => {
    const id = params.get(key) as GroupId | null;
    return (id && id in groups && versionFor(article, id)) || versionFor(article, fallback)!;
  };
  const left = pick('a', 'baseline');
  const right = pick('b', group === 'baseline' ? article.versions[0].groups[0] : group);
  const leftGroup = left.groups[0];
  const rightGroup = right.groups[0];

  const choose = (key: 'a' | 'b', value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next, { replace: true });
    setExpanded(new Set());
  };

  const rows = compareBlocks(left.blocks, right.blocks);
  const changed = rows.filter((row) => row.type === 'changed');
  const totals = changed.reduce(
    (sum, row) => {
      const words = wordsChanged(row.left, row.right);
      return { removed: sum.removed + words.removed, added: sum.added + words.added };
    },
    { removed: 0, added: 0 },
  );

  const picker = (key: 'a' | 'b', selected: Version, label: string) => (
    <label className='compare-pick'>
      <span>{label}</span>
      <span className='compare-select'>
        <Stripes ids={selected.groups} />
        <select value={selected.groups[0]} onChange={(event) => choose(key, event.target.value)}>
          {article.versions.map((version) => (
            <option key={version.cid} value={version.groups[0]}>
              {versionLabel(version, groupName)}
            </option>
          ))}
        </select>
      </span>
    </label>
  );

  return (
    <div className='compare' style={pigmentVars(leftGroup, rightGroup)}>
      <div className='compare-controls'>
        {picker('a', left, 'From')}
        {picker('b', right, 'To')}
      </div>

      {left.cid === right.cid ? (
        <p className='compare-summary'>You picked the same version twice. Choose two different versions to see where they disagree.</p>
      ) : (
        <>
          <p className='compare-summary'>
            {changed.length === 1 ? 'They differ in one place' : `They differ in ${changed.length} places`}: {totals.removed} words only in the first, {totals.added} only
            in the second. <del>Struck text</del> is only in {versionLabel(left, groupName)}; <ins>marked text</ins> is only in {versionLabel(right, groupName)}.
          </p>
          {[left, right].map((side) => side.history[0].sources && <EditionSources key={side.cid} sources={side.history[0].sources} />)}
          <div className='compare-body'>
            {rows.map((row, index) => {
              if (row.type === 'same') {
                if (expanded.has(index)) return row.blocks.map((block, offset) => <BlockText key={`${index}-${offset}`} block={block} />);
                const paragraphs = row.blocks.filter((block) => block.kind === 'paragraph').length;
                return (
                  <button key={index} type='button' className='compare-fold' onClick={() => setExpanded((current) => new Set(current).add(index))}>
                    {paragraphs === 0 ? 'Show the matching heading' : `Show ${paragraphs} matching ${paragraphs === 1 ? 'paragraph' : 'paragraphs'}`}
                  </button>
                );
              }
              const length = Math.max(row.left.length, row.right.length);
              return (
                <div key={index} className='compare-change'>
                  {Array.from({ length }, (_, offset) => (
                    <DiffBlock key={offset} before={row.left[offset]} after={row.right[offset]} />
                  ))}
                  {article.title === 'Pluto' &&
                    (left.groups.includes('geoscience') || right.groups.includes('geoscience')) &&
                    (row.left.includes(left.blocks[0]) || row.right.includes(right.blocks[0])) && <PlutoSources />}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
