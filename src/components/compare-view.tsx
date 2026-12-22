import { articleSource } from '../lib/wikipedia';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../lib/catalog';
import type { GroupId } from '../data/groups';
import { guideForTitle } from '../data/guides';
import { compareBlocks, countWords, wordDiff, type Row } from '../lib/align';
import { pathForTitle, versionFor, versionLabel, type Article, type Version } from '../lib/article';
import type { Block } from '../lib/blocks';
import { EditionSources } from './edition-sources';
import { PlutoSources } from './pluto-sources';
import { BlockText, DiffBlock, pigmentVars, Stripes } from './text';
import { SelectionCredit } from './selection';
import { Activity } from './activity';
import { CopyPage } from './guide';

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
  const groups = useCatalog();
  const groupName = (id: GroupId) => groups[id].name;
  const [params, setParams] = useSearchParams();
  const source = articleSource(params);
  const full = source.size ? '&' + source : '';

  if (article.versions.length === 1) {
    return (
      <div className='compare-empty'>
        <p>Only the Wikipedia version of {article.title} is available here. Choose a paragraph, cite a source and share the changes side by side.</p>
        <Link to={'/wiki/' + pathForTitle(article.title) + '?edit=1' + full}>Write a version</Link>
        <Activity title={article.title} revision={article.baseline.wikipediaRevision} />
      </div>
    );
  }

  const pick = (key: 'a' | 'b', fallback: GroupId): Version => {
    const id = params.get(key) as GroupId | null;
    return (id && Object.hasOwn(groups, id) && versionFor(article, id)) || versionFor(article, fallback)!;
  };
  const left = pick('a', 'baseline');
  const right = pick('b', group === 'baseline' ? article.versions[0].groups[0] : group);
  const personal = right.selection ?? left.selection;
  const leftGroup = left.groups[0];
  const rightGroup = right.groups[0];
  const guide = guideForTitle(article.title);
  const path = '/wiki/' + pathForTitle(article.title);
  const canonical = path + '/compare?a=' + leftGroup + '&b=' + rightGroup + full;
  const pluto = article.title === 'Pluto' && [leftGroup, rightGroup].includes('geoscience') && [leftGroup, rightGroup].includes('baseline');

  const choose = (key: 'a' | 'b', value: string) => {
    const next = new URLSearchParams(params);
    next.set('a', key === 'a' ? value : leftGroup);
    next.set('b', key === 'b' ? value : rightGroup);
    setParams(next, { replace: true });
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
      {pluto ? (
        <section className='pluto-explainer'>
          <p className='comparison-quote'>Pluto is a {leftGroup === 'baseline' ? <del>dwarf</del> : <ins>dwarf</ins>} planet.</p>
          <PlutoSources />
        </section>
      ) : (
        guide &&
        [leftGroup, rightGroup].includes('guides') &&
        left.cid !== right.cid && (
          <section className='guide-explainer'>
            <h2>{guide.question}</h2>
            <p>{guide.lead}</p>
            <Link to={'/discover/' + guide.slug}>Read the arguments and sources in Infinipedia Guides</Link>
          </section>
        )
      )}
      <div className='compare-controls'>
        {picker('a', left, 'From')}
        {picker('b', right, 'To')}
      </div>

      {left.cid === right.cid ? (
        <p className='compare-summary'>You picked the same version twice. Choose two different versions to see where they disagree.</p>
      ) : (
        <>
          <div className='compare-actions'>
            {personal ? <CopyPage label='Copy signed version link' path={'/v/' + personal.token} /> : <CopyPage label='Copy comparison link' path={canonical} />}
            <Link to={path + '?v=' + rightGroup + full + '&edit=1'}>Write a version</Link>
          </div>
          <p className='compare-summary'>
            {changed.length === 0 ? 'The text matches.' : changed.length === 1 ? 'One changed passage.' : `${changed.length} changes.`}
            {changed.length > 0 && (
              <>
                {' '}
                <del>{totals.removed} words</del> only in the first version. <ins>{totals.added} words</ins> only in the second.
              </>
            )}
          </p>
          {[left, right].map((side) => side.history[0].sources && <EditionSources key={side.cid} sources={side.history[0].sources} />)}
          {[left, right].map((side) => side.selection && <SelectionCredit key={side.cid} selection={side.selection} />)}
          <CompareRows rows={rows} key={left.cid + right.cid} />
        </>
      )}
    </div>
  );
}

export function CompareRows({ rows }: { rows: Row[] }) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  return (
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
          </div>
        );
      })}
    </div>
  );
}
