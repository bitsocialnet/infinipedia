import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import type { GroupId } from '../data/groups';
import { guideForTitle } from '../data/guides';
import { compareBlocks, type Row } from '../lib/align';
import { pathForTitle, versionFor, viewsOf, type Article, type Version } from '../lib/article';
import { useViewNames } from '../lib/catalog';
import { useGuideLabels } from '../lib/guide-labels';
import { articleSource } from '../lib/wikipedia';
import { EditionSources } from './edition-sources';
import { CopyPage } from './guide';
import { SelectionCredit } from './selection';
import { BlockText, DiffBlock, DiffPair } from './text';

export function CompareView({ article, current }: { article: Article; current: Version }) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { viewName } = useViewNames(article.title);
  const { questionLabel } = useGuideLabels();
  const views = viewsOf(article);
  const wikipedia = views[0];
  const pick = (key: 'a' | 'b') => versionFor(article, params.get(key) as GroupId);
  const right = pick('b') ?? (current === wikipedia ? views[1] : current);
  const left = pick('a') ?? wikipedia;
  const rows = right ? compareBlocks(left.blocks, right.blocks) : [];
  const path = '/wiki/' + pathForTitle(article.title);
  const source = articleSource(params).toString();
  const full = source && '&' + source;

  if (!right)
    return (
      <div className='compare-empty'>
        <p>{t('only_wikipedia', { title: article.title })}</p>
        <Link className='fork-primary' to={path + '?edit=1' + full}>
          {t('add_your_point_of_view')}
        </Link>
      </div>
    );

  const choose = (key: 'a' | 'b', value: string) => {
    const next = new URLSearchParams({ a: left.groups[0], b: right.groups[0], [key]: value });
    const revision = params.get('oldid');
    if (revision) next.set('oldid', revision);
    setParams(next, { replace: true });
  };
  const picker = (key: 'a' | 'b', selected: Version, label: string) => (
    <select aria-label={label} value={selected.groups[0]} onChange={(event) => choose(key, event.target.value)}>
      {views.map((version) => (
        <option key={version.cid} value={version.groups[0]}>
          {viewName(version)}
        </option>
      ))}
    </select>
  );
  const changed = rows.some((row) => row.type === 'changed');
  const guide = guideForTitle(article.title);
  const signed = right.selections ?? left.selections;
  // One signed edit has a link of its own. A community with several shares the comparison.
  const link = signed?.length === 1 ? '/v/' + signed[0].token : `${path}/compare?a=${left.groups[0]}&b=${right.groups[0]}${full}`;

  return (
    <div className='compare'>
      <div className='pair compare-pick'>
        {picker('a', left, t('left_point_of_view'))}
        {picker('b', right, t('right_point_of_view'))}
      </div>
      {left.cid === right.cid ? (
        <p>{t('choose_two_points_of_view')}</p>
      ) : (
        <>
          {!changed && <p>{t('these_read_the_same')}</p>}
          <CompareRows rows={rows} names={[viewName(left), viewName(right)]} key={left.cid + right.cid} />
          <div className='pair pair-sources'>
            {[left, right].map((side) => (
              <div key={side.cid}>
                {side.history[0].sources && <EditionSources sources={side.history[0].sources} />}
                {side.selections?.map((selection) => (
                  <SelectionCredit key={selection.cid} selection={selection} article={article} />
                ))}
              </div>
            ))}
          </div>
          <div className='compare-actions'>
            <CopyPage label={t('copy_link')} path={link} />
            {guide && <Link to={'/discover/' + guide.slug}>{questionLabel(guide)}</Link>}
          </div>
        </>
      )}
    </div>
  );
}

// Two columns when the texts have names. A single column of changes for two dates of the same Wikipedia article.
export function CompareRows({ rows, names }: { rows: Row[]; names?: [string, string] }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  return (
    <div className='compare-body'>
      {rows.map((row, index) => {
        if (row.type === 'same') {
          if (expanded.has(index)) return row.blocks.map((block, offset) => <BlockText key={`${index}-${offset}`} block={block} />);
          return (
            <button key={index} type='button' className='compare-fold' onClick={() => setExpanded((current) => new Set(current).add(index))}>
              {t('show_the_same_text')}
            </button>
          );
        }
        return Array.from({ length: Math.max(row.left.length, row.right.length) }, (_, offset) =>
          names ? (
            <DiffPair key={`${index}-${offset}`} before={row.left[offset]} after={row.right[offset]} names={names} />
          ) : (
            <div key={`${index}-${offset}`} className='compare-change'>
              <DiffBlock before={row.left[offset]} after={row.right[offset]} />
            </div>
          ),
        );
      })}
    </div>
  );
}
