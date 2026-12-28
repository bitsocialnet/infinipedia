import { localizeError } from '../lib/translations';
import { useTranslation } from 'react-i18next';
import { Suspense, use, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Activity } from '../components/activity';
import { CompareView } from '../components/compare-view';
import { Contents } from '../components/contents';
import { HistoryView } from '../components/history-view';
import { PassageEditor } from '../components/passage-editor';
import { ReadView } from '../components/read-view';
import { ViewPicker } from '../components/view-picker';
import { SaveButton } from '../components/watchlist';
import { isCommunityId, isIssueId, isSavedId, type GroupId } from '../data/groups';
import { planetaryTitles } from '../data/planetary-baselines';
import { loadArticle, pathForTitle, retryArticle, titleFromPath, versionFor, type Article } from '../lib/article';
import { useCommunities, useShelves } from '../lib/community/store';
import { useEdition } from '../lib/edition-store';
import { withEdition } from '../lib/edition-version';
import { useFollows } from '../lib/follows';
import { useIssues } from '../lib/issue-store';
import { issueShelves, withShelves } from '../lib/issue-version';
import type { Passage } from '../lib/passage';
import { useSavedShelves } from '../lib/saved-views';
import { articleSource, revisionId } from '../lib/wikipedia';

export type Mode = 'read' | 'compare' | 'history';

export function ArticlePage({ mode }: { mode: Mode }) {
  const { t } = useTranslation();
  const title = titleFromPath(useParams().title ?? '');
  return (
    <Suspense
      fallback={
        <div className='article-layout'>
          <header className='article-header'>
            <div className='article-title'>
              <h1>{title}</h1>
            </div>
            <p className='article-loading' role='status'>
              {t('loading_title', { title })}
            </p>
          </header>
        </div>
      }
    >
      <ArticleLoader title={title} mode={mode} />
    </Suspense>
  );
}

function ArticleLoader({ title, mode }: { title: string; mode: Mode }) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const oldid = revisionId(params.get('oldid'));
  const [, refresh] = useState(0);
  if (params.has('oldid') && !oldid)
    return (
      <p className='status' role='alert'>
        {t('invalid_wikipedia_revision')}
      </p>
    );
  const result = use(loadArticle(title, oldid));
  if (result.status !== 'ok') {
    const missing = result.status === 'missing';
    return (
      <div className='status'>
        <title>{`${title} – Infinipedia`}</title>
        <h1>{title}</h1>
        <p>{missing ? t('wikipedia_has_no_article_with_this_title') : t('article_load_failed', { reason: localizeError(result.message) })}</p>
        {missing ? (
          <Link to='/'>{t('back_to_search')}</Link>
        ) : (
          <button
            type='button'
            className='fork-primary'
            onClick={() => {
              retryArticle(title, oldid);
              refresh((value) => value + 1);
            }}
          >
            {t('try_again')}
          </button>
        )}
      </div>
    );
  }
  if (oldid && result.article.title !== title)
    return <Navigate replace to={'/wiki/' + pathForTitle(result.article.title) + (mode === 'read' ? '' : '/' + mode) + '?' + params} />;
  return <ArticleView key={result.article.title} article={result.article} mode={mode} />;
}

function ArticleView({ article: base, mode }: { article: Article; mode: Mode }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<Passage | null>(null);
  const { edition, status } = useEdition();
  const issues = useIssues();
  const communities = useCommunities();
  const groupShelves = useShelves();
  const saved = useSavedShelves(base.title);
  const shelves = useMemo(() => [...groupShelves, ...issueShelves(issues.entries), ...saved.shelves], [groupShelves, issues.entries, saved.shelves]);
  const article = useMemo(() => withShelves(withEdition(base, edition), shelves), [base, edition, shelves]);
  const follows = useFollows();
  const [params] = useSearchParams();
  const requested = ((mode === 'compare' && params.get('b')) || params.get('v')) as GroupId | null;

  // Wait for whatever the reader asked for. Otherwise Wikipedia would flash by first.
  const first = follows.includes('baseline') ? follows.slice(0, follows.indexOf('baseline')) : follows;
  const asked = [...first, requested, params.get('a')];
  const waiting =
    (!issues.ready && asked.some(isIssueId)) ||
    (!communities.ready && asked.some(isCommunityId)) ||
    (!saved.ready && asked.some(isSavedId)) ||
    (status === 'loading' && !edition && asked.includes('planetary') && planetaryTitles.includes(article.title));
  if (waiting)
    return (
      <p className='status' role='status'>
        {t('opening_this_point_of_view')}
      </p>
    );

  const found = requested && versionFor(article, requested);
  const preferred = found ? requested : (first.find((id) => versionFor(article, id)) ?? 'baseline');
  const version = versionFor(article, preferred)!;
  const path = '/wiki/' + pathForTitle(article.title);
  const source = articleSource(params).toString();
  const linkTo = (page: string, query = '') => path + page + (source || query ? '?' + [source, query].filter(Boolean).join('&') : '');
  const view = requested ? 'v=' + preferred : '';
  const editing = mode === 'read' && params.get('edit') === '1';
  const tab = (name: string, active: boolean, to: string, className?: string) => (
    <Link className={className} to={to} aria-current={active ? 'page' : undefined}>
      {name}
    </Link>
  );

  return (
    <div className='article-layout'>
      <title>{`${article.title} – Infinipedia`}</title>
      <header className='article-header'>
        <div className='article-title'>
          <h1>{article.title}</h1>
          <ViewPicker article={article} current={version} shelves={shelves} linkTo={(query) => linkTo('', query)} />
        </div>
        <nav className='tabs' aria-label={t('article_views')}>
          {tab(t('article'), mode === 'read' && !editing, linkTo('', view))}
          {(article.versions.length > 1 || mode === 'compare') && tab(t('compare'), mode === 'compare', linkTo('/compare', view))}
          {tab(t('edit'), editing, linkTo('', [view, 'edit=1'].filter(Boolean).join('&')), 'tabs-end')}
          {tab(t('history'), mode === 'history', linkTo('/history', view))}
          <SaveButton key={article.title} title={article.title} revision={article.baseline.wikipediaRevision} />
        </nav>
      </header>
      {mode === 'read' && (
        <aside className='rail' aria-label={t('article_navigation')}>
          <Contents key={version.cid} blocks={version.blocks} />
        </aside>
      )}
      <div className='article-main'>
        {requested && !found && <p className='choose-note'>{t('point_of_view_unavailable')}</p>}
        {mode === 'read' && <ReadView key={version.cid} article={article} version={version} editing={editing} linkTo={linkTo} onEdit={setDraft} />}
        {draft && <PassageEditor passage={draft} onClose={() => setDraft(null)} />}
        {mode === 'compare' && <CompareView article={article} current={version} />}
        {mode === 'history' && (
          <>
            {preferred !== 'baseline' && <HistoryView version={version} title={article.title} />}
            <Activity key={article.title} title={article.title} revision={article.baseline.wikipediaRevision} />
          </>
        )}
      </div>
    </div>
  );
}
