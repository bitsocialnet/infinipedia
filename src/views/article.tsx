import { localizeError } from '../lib/translations';
import { useTranslation } from 'react-i18next';
import { articleSource, revisionId } from '../lib/wikipedia';
import { Suspense, use, useMemo, useState } from 'react';
import { Link, Navigate, NavLink, useParams, useSearchParams } from 'react-router-dom';
import { Activity } from '../components/activity';
import { WatchButton } from '../components/watchlist';
import { CompareView } from '../components/compare-view';
import { HistoryView } from '../components/history-view';
import { PassageEditor } from '../components/passage-editor';
import type { Passage } from '../lib/passage';
import { ReadView } from '../components/read-view';
import { AppearanceRail } from '../components/appearance';
import { VersionRail } from '../components/version-rail';
import { planetaryTitles } from '../data/planetary-baselines';
import { isCommunityId, isIssueId, type GroupId } from '../data/groups';
import { loadArticle, pathForTitle, retryArticle, titleFromPath, versionFor, type Article } from '../lib/article';
import { useEdition } from '../lib/edition-store';
import { issueShelves, withShelves } from '../lib/issue-version';
import { useIssues } from '../lib/issue-store';
import { useCommunities, useShelves } from '../lib/community/store';
import { SavedForArticle } from '../components/selection';
import { withEdition } from '../lib/edition-version';
import { useFollows } from '../lib/follows';

export type Mode = 'read' | 'compare' | 'history';

export function ArticlePage({ mode }: { mode: Mode }) {
  const { t } = useTranslation();
  const title = titleFromPath(useParams().title ?? '');
  return (
    <Suspense
      fallback={
        <div className='article-layout'>
          <header className='article-header'>
            <h1>{title}</h1>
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
  const full = params.get('full') === '1' || !!oldid;
  const [, refresh] = useState(0);
  if (params.has('oldid') && !oldid)
    return (
      <p className='status' role='alert'>
        {t('invalid_wikipedia_revision')}
      </p>
    );
  const result = use(loadArticle(title, full, oldid));
  if (result.status === 'missing') {
    return (
      <div className='status'>
        <title>{`${title} – Infinipedia`}</title>
        <h1>{title}</h1>
        <p>{t('wikipedia_has_no_article_with_this_title')}</p>
        <Link to='/'>{t('back_to_search')}</Link>
      </div>
    );
  }
  if (result.status === 'error') {
    return (
      <div className='status'>
        <title>{`${title} – Infinipedia`}</title>
        <h1>{title}</h1>
        <p>{t('article_load_failed', { reason: localizeError(result.message) })}</p>
        <button
          type='button'
          className='fork-primary'
          onClick={() => {
            retryArticle(title, full, oldid);
            refresh((value) => value + 1);
          }}
        >
          {t('try_again')}
        </button>
      </div>
    );
  }
  if (oldid && result.article.title !== title)
    return <Navigate replace to={'/wiki/' + pathForTitle(result.article.title) + (mode === 'read' ? '' : '/' + mode) + '?' + params} />;
  return <ArticleView key={result.article.title} article={result.article} mode={mode} />;
}

// The version a reader sees by default: the first group they follow that publishes one, then the baseline.
export function defaultGroup(article: Article, follows: GroupId[]): GroupId {
  return follows.find((group) => versionFor(article, group)) ?? 'baseline';
}

function ArticleView({ article: base, mode }: { article: Article; mode: Mode }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<Passage | null>(null);
  const { edition, status } = useEdition();
  const { ready, entries } = useIssues();
  const communities = useCommunities();
  const groupShelves = useShelves();
  const shelves = useMemo(() => [...groupShelves, ...issueShelves(entries)], [groupShelves, entries]);
  const article = useMemo(() => withShelves(withEdition(base, edition), shelves), [base, edition, shelves]);
  const follows = useFollows();
  const [params] = useSearchParams();
  const requested = ((mode === 'compare' && params.get('b')) || params.get('v')) as GroupId | null;
  const asked = [...follows, requested, params.get('a')];
  if ((!ready && asked.some(isIssueId)) || (!communities.ready && asked.some(isCommunityId)))
    return (
      <p className='status' role='status'>
        {t('checking_your_saved_editions')}
      </p>
    );
  // Pinned examples and full Wikipedia articles have separate revisions of the same title.
  const onFullArticle = (id: GroupId) =>
    !article.live && shelves.some((shelf) => shelf.id === id && shelf.selections.some(({ passage: { original } }) => original.live && original.title === article.title));
  const preferred =
    requested ??
    follows.find((id) => (id === 'planetary' && status === 'loading' && planetaryTitles.includes(article.title)) || versionFor(article, id) || onFullArticle(id));
  if (preferred && onFullArticle(preferred)) {
    const next = new URLSearchParams(params);
    next.set('full', '1');
    return <Navigate replace to={'?' + next} />;
  }
  if (preferred === 'planetary' && planetaryTitles.includes(article.title) && !edition && status === 'loading') {
    return (
      <p className='status' role='status'>
        {t('verifying_the_planetary_desk_edition')}
      </p>
    );
  }
  if (requested === 'planetary' && !versionFor(article, 'planetary')) {
    return (
      <section className='status'>
        <h1>{t('planetary_desk_version_unavailable')}</h1>
        <p>{t('unavailable_edition', { title: article.title })}</p>
        <Link to={`/wiki/${pathForTitle(article.title)}?v=baseline`}>{t('read_the_wikipedia_baseline')}</Link> · <Link to='/groups'>{t('check_the_publisher')}</Link>
      </section>
    );
  }
  const selected = requested && versionFor(article, requested) ? requested : defaultGroup(article, follows);
  const group = mode === 'compare' && selected === 'baseline' && !params.has('b') ? article.versions[0].groups[0] : selected;
  const version = versionFor(article, group)!;
  const path = `/wiki/${pathForTitle(article.title)}`;
  const query = articleSource(params);
  if (requested || mode === 'compare') query.set('v', group);
  const suffix = query.size ? '?' + query : '';

  return (
    <div className='article-layout'>
      <title>{`${article.title} – Infinipedia`}</title>
      <header className='article-header'>
        <div className='article-title'>
          <h1>{article.title}</h1>
          <WatchButton key={article.title} title={article.title} revision={article.baseline.wikipediaRevision} />
        </div>
        <nav className='tabs' aria-label={t('article_views')}>
          <NavLink to={`${path}${suffix}`} end>
            {t('read')}
          </NavLink>
          <NavLink to={`${path}/compare${mode === 'compare' ? '?' + params : suffix}`}>{t('compare_versions')}</NavLink>
          <NavLink to={`${path}/history${suffix}`}>{t('history')}</NavLink>
        </nav>
      </header>
      <VersionRail article={article} current={version} group={group} mode={mode} follows={follows} />
      <AppearanceRail />
      <div className='article-main'>
        {(isIssueId(requested) || isCommunityId(requested)) && !versionFor(article, requested) && (
          <p className='choose-note'>{selected === 'baseline' ? t('show_wikipedia') : t('show_next_edition')}</p>
        )}
        {params.has('oldid') && (
          <p className='revision-notice'>
            {t('viewing_revision', { revision: article.baseline.wikipediaRevision })}{' '}
            <Link to={path + '?full=1&v=baseline'} onClick={() => retryArticle(article.title, true)}>
              {t('latest_article')}
            </Link>
          </p>
        )}
        <SavedForArticle article={article} shelves={shelves} />
        {mode === 'read' && <ReadView key={version.cid} article={article} version={version} onEdit={setDraft} />}
        {draft && <PassageEditor passage={draft} onClose={() => setDraft(null)} />}
        {mode === 'compare' && <CompareView article={article} group={group} />}
        {mode === 'history' && <Activity key={article.title} title={article.title} revision={article.baseline.wikipediaRevision} />}
        {mode === 'history' && <HistoryView version={version} group={group} />}
      </div>
    </div>
  );
}
