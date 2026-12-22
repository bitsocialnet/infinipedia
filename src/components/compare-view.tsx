import { useGuideLabels } from '../lib/guide-labels';
import { useTranslation, Trans } from 'react-i18next';
import { articleSource } from '../lib/wikipedia';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCatalog, versionLabel } from '../lib/catalog';
import type { GroupId } from '../data/groups';
import { guideForTitle } from '../data/guides';
import { compareBlocks, countWords, wordDiff, type Row } from '../lib/align';
import { pathForTitle, versionFor, type Article, type Version } from '../lib/article';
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
  const { t } = useTranslation();
  const { questionLabel } = useGuideLabels();
  const groups = useCatalog();
  const groupName = (id: GroupId) => groups[id].name;
  const [params, setParams] = useSearchParams();
  const source = articleSource(params);
  const full = source.size ? '&' + source : '';

  if (article.versions.length === 1) {
    return (
      <div className='compare-empty'>
        <p>{t('only_wikipedia', { title: article.title })}</p>
        <Link to={'/wiki/' + pathForTitle(article.title) + '?edit=1' + full}>{t('write_a_version')}</Link>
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
          <p className='comparison-quote'>
            <Trans i18nKey='pluto_definition' components={{ term: <span />, change: leftGroup === 'baseline' ? <del /> : <ins /> }} />
          </p>
          <PlutoSources />
        </section>
      ) : (
        guide &&
        [leftGroup, rightGroup].includes('guides') &&
        left.cid !== right.cid && (
          <section className='guide-explainer'>
            <h2>{questionLabel(guide)}</h2>
            <p lang='en'>{guide.lead}</p>
            <Link to={'/discover/' + guide.slug}>{t('read_the_arguments_and_sources_in_infinipedia')}</Link>
          </section>
        )
      )}
      <div className='compare-controls'>
        {picker('a', left, t('from'))}
        {picker('b', right, t('to'))}
      </div>

      {left.cid === right.cid ? (
        <p className='compare-summary'>{t('you_picked_the_same_version_twice_choose')}</p>
      ) : (
        <>
          <div className='compare-actions'>
            {personal ? (
              <CopyPage label={t('copy_signed_version_link')} path={'/v/' + personal.token} />
            ) : (
              <CopyPage label={t('copy_comparison_link')} path={canonical} />
            )}
            <Link to={path + '?v=' + rightGroup + full + '&edit=1'}>{t('write_a_version')}</Link>
          </div>
          <p className='compare-summary'>
            {changed.length === 0 ? t('the_text_matches') : changed.length === 1 ? t('one_changed_passage') : t('changes_count', { number: changed.length })}
            {changed.length > 0 && (
              <>
                {' '}
                <Trans i18nKey='unique_words' components={{ left: <del />, right: <ins /> }} values={{ removed: totals.removed, added: totals.added }} />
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
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  return (
    <div className='compare-body'>
      {rows.map((row, index) => {
        if (row.type === 'same') {
          if (expanded.has(index)) return row.blocks.map((block, offset) => <BlockText key={`${index}-${offset}`} block={block} />);
          const paragraphs = row.blocks.filter((block) => block.kind === 'paragraph').length;
          return (
            <button key={index} type='button' className='compare-fold' onClick={() => setExpanded((current) => new Set(current).add(index))}>
              {paragraphs === 0 ? t('show_the_matching_heading') : paragraphs === 1 ? t('show_one_match') : t('show_matching', { number: paragraphs })}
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
