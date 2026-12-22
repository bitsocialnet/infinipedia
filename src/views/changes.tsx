import { useTranslation } from 'react-i18next';
import { Suspense, use, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CompareRows } from '../components/compare-view';
import { CopyPage } from '../components/guide';
import { MarkReviewed } from '../components/watchlist';
import { compareBlocks } from '../lib/align';
import { loadArticle, pathForTitle, retryArticle, titleFromPath, type Article } from '../lib/article';
import { wikiDiff } from '../lib/wiki-history';
import { wikipediaRevisionUrl, revisionId } from '../lib/wikipedia';

function Diff({ left, right }: { left: Article; right: Article }) {
  const { t } = useTranslation();
  const from = left.baseline.wikipediaRevision;
  const to = right.baseline.wikipediaRevision;
  const rows = useMemo(() => compareBlocks(left.versions.at(-1)!.blocks, right.versions.at(-1)!.blocks, 600), [left, right]);
  const count = rows?.filter((row) => row.type === 'changed').length;
  return (
    <>
      <div className='revision-pair' role='group' aria-label={t('revision')}>
        <span>
          <del>{t('from')}</del> <a href={wikipediaRevisionUrl(from)}>{t('revision_number', { number: from })}</a>
        </span>
        <span>
          <ins>{t('to')}</ins> <a href={wikipediaRevisionUrl(to)}>{t('revision_number', { number: to })}</a>
        </span>
      </div>
      <p className='change-count'>
        {!rows
          ? t('this_comparison_is_too_large_for_the')
          : count
            ? count === 1
              ? t('one_changed_passage')
              : t('changed_passages', { number: count })
            : t('the_extracted_paragraphs_and_headings_match')}{' '}
        {t('text_by_english_wikipedia_contributors_the_full')}
      </p>
      <div className='version-actions'>
        <a href={wikiDiff(from, to)}>{t('full_wikipedia_diff')}</a>
        <CopyPage label={t('copy_comparison_link')} />
        <MarkReviewed title={left.title} from={from} to={to} />
      </div>
      {!!count && rows && <CompareRows rows={rows} />}
      <div className='version-actions'>
        <Link to={'/wiki/' + pathForTitle(right.title) + '?oldid=' + to + '&v=baseline'}>{t('read_this_revision')}</Link>
        <Link to={'/wiki/' + pathForTitle(right.title) + '?oldid=' + to + '&v=baseline&edit=1'}>{t('write_a_version')}</Link>
        <Link to='/library'>{t('library')}</Link>
      </div>
    </>
  );
}

function Revisions({ title, from, to }: { title: string; from: number; to: number }) {
  const { t } = useTranslation();
  const [, refresh] = useState(0);
  const earlier = loadArticle(title, true, from);
  const later = loadArticle(title, true, to);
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
            if (left.status !== 'ok') retryArticle(title, true, from);
            if (right.status !== 'ok') retryArticle(title, true, to);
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
