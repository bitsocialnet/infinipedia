import { useTranslation } from 'react-i18next';
import { Suspense, use, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CompareRows } from '../components/compare-view';
import { CopyPage } from '../components/guide';
import { MarkReviewed } from '../components/watchlist';
import { compareBlocks } from '../lib/align';
import { loadArticle, pathForTitle, retryArticle, titleFromPath, type Article } from '../lib/article';
import { wikiDiff } from '../lib/wiki-history';
import { revisionId } from '../lib/wikipedia';

function Diff({ left, right }: { left: Article; right: Article }) {
  const { t } = useTranslation();
  const from = left.baseline.wikipediaRevision;
  const to = right.baseline.wikipediaRevision;
  const rows = useMemo(() => compareBlocks(left.versions.at(-1)!.blocks, right.versions.at(-1)!.blocks, 600), [left, right]);
  const count = rows?.filter((row) => row.type === 'changed').length;
  return (
    <>
      <p className='change-count'>
        {!rows
          ? t('this_comparison_is_too_large_for_the')
          : count
            ? count === 1
              ? t('one_changed_passage')
              : t('changed_passages', { number: count })
            : t('these_read_the_same')}{' '}
        <a href={wikiDiff(from, to)}>{t('full_wikipedia_diff')}</a>
      </p>
      <div className='version-actions'>
        <CopyPage label={t('copy_link')} />
        <MarkReviewed title={left.title} from={from} to={to} />
      </div>
      {!!count && rows && <CompareRows rows={rows} />}
      <div className='version-actions'>
        <Link to={'/wiki/' + pathForTitle(right.title) + '?oldid=' + to + '&v=baseline'}>{t('read_this_text')}</Link>
      </div>
    </>
  );
}

function Revisions({ title, from, to }: { title: string; from: number; to: number }) {
  const { t } = useTranslation();
  const [, refresh] = useState(0);
  const earlier = loadArticle(title, from);
  const later = loadArticle(title, to);
  const left = use(earlier);
  const right = use(later);
  if (left.status !== 'ok' || right.status !== 'ok')
    return (
      <div role='status'>
        <p>{t('could_not_load_both_wikipedia_revisions_check')}</p>
        <button
          className='text-button'
          type='button'
          onClick={() => {
            if (left.status !== 'ok') retryArticle(title, from);
            if (right.status !== 'ok') retryArticle(title, to);
            refresh((n) => n + 1);
          }}
        >
          {t('try_again')}
        </button>{' '}
        · <a href={wikiDiff(from, to)}>{t('open_wikipedia')}</a>
      </div>
    );
  if (left.article.title !== title || right.article.title !== title)
    return (
      <p role='alert'>
        {t('these_revisions_do_not_both_belong_to')} <a href={wikiDiff(from, to)}>{t('check_on_wikipedia')}</a>
      </p>
    );
  return <Diff left={left.article} right={right.article} />;
}

export function ChangesPage() {
  const { t } = useTranslation();
  const title = titleFromPath(useParams().title ?? '');
  const [params] = useSearchParams();
  const from = revisionId(params.get('from'));
  const to = revisionId(params.get('to'));
  return (
    <article className='wiki-changes'>
      <title>{t('title_changes', { title })}</title>
      <Link to={'/wiki/' + pathForTitle(title) + '/history'}>{t('article_history', { title })}</Link>
      <h1>{t('changes_title', { title })}</h1>
      {from && to && from !== to ? (
        <Suspense fallback={<p role='status'>{t('comparing_wikipedia_revisions')}</p>}>
          <Revisions title={title} from={from} to={to} key={title + ':' + from + ':' + to} />
        </Suspense>
      ) : (
        <p role='alert'>{t('use_two_different_revision_numbers_to_compare')}</p>
      )}
    </article>
  );
}
