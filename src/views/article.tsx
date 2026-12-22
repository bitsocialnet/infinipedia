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
import { isIssueId, type GroupId } from '../data/groups';
import { loadArticle, pathForTitle, retryArticle, titleFromPath, versionFor, type Article } from '../lib/article';
import { useEdition } from '../lib/edition-store';
import { selectionFor, withIssues } from '../lib/issue-version';
import { useIssues } from '../lib/issue-store';
import { SavedForArticle } from '../components/selection';
import { withEdition } from '../lib/edition-version';
import { useFollows } from '../lib/follows';

export type Mode = 'read' | 'compare' | 'history';

export function ArticlePage({ mode }: { mode: Mode }) {
  const title = titleFromPath(useParams().title ?? '');
  return (
    <Suspense
      fallback={
        <p className='status' role='status'>
          Loading {title}…
        </p>
      }
    >
      <ArticleLoader title={title} mode={mode} />
    </Suspense>
  );
}

function ArticleLoader({ title, mode }: { title: string; mode: Mode }) {
  const [params] = useSearchParams();
  const oldid = revisionId(params.get('oldid'));
  const full = params.get('full') === '1' || !!oldid;
  const [, refresh] = useState(0);
  if (params.has('oldid') && !oldid)
    return (
      <p className='status' role='alert'>
        Invalid Wikipedia revision.
      </p>
    );
  const result = use(loadArticle(title, full, oldid));
  if (result.status === 'missing') {
    return (
      <div className='status'>
        <title>{`${title} – Infinipedia`}</title>
        <h1>{title}</h1>
        <p>Wikipedia has no article with this title. Check the spelling or search for a related title.</p>
        <Link to='/'>Back to search</Link>
      </div>
    );
  }
  if (result.status === 'error') {
    return (
      <div className='status'>
        <title>{`${title} – Infinipedia`}</title>
        <h1>{title}</h1>
        <p>Could not load this article from Wikipedia. {result.message}.</p>
        <button
          type='button'
          className='fork-primary'
          onClick={() => {
            retryArticle(title, full, oldid);
            refresh((value) => value + 1);
          }}
        >
          Try again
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
  const [draft, setDraft] = useState<Passage | null>(null);
  const { edition, status } = useEdition();
  const { ready, entries } = useIssues();
  const article = useMemo(() => withIssues(withEdition(base, edition), entries), [base, edition, entries]);
  const follows = useFollows();
  const [params] = useSearchParams();
  const requested = ((mode === 'compare' && params.get('b')) || params.get('v')) as GroupId | null;
  if (!ready && (follows.some(isIssueId) || isIssueId(requested) || isIssueId(params.get('a'))))
    return (
      <p className='status' role='status'>
        Checking your saved editions…
      </p>
    );
  // Pinned examples and full Wikipedia articles have separate revisions of the same title.
  const onFullArticle = (id: GroupId) =>
    !article.live && isIssueId(id) && entries.some((entry) => entry.issue.id === id && selectionFor(article.title, entry)?.passage.original.live);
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
        Verifying the Planetary Desk edition…
      </p>
    );
  }
  if (requested === 'planetary' && !versionFor(article, 'planetary')) {
    return (
      <section className='status'>
        <h1>Planetary Desk version unavailable</h1>
        <p>A verified edition for {article.title} is unavailable in this browser.</p>
        <Link to={`/wiki/${pathForTitle(article.title)}?v=baseline`}>Read the Wikipedia baseline</Link> · <Link to='/groups'>Check the publisher</Link>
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
        <nav className='tabs' aria-label='Article views'>
          <NavLink to={`${path}${suffix}`} end>
            Read
          </NavLink>
          <NavLink to={`${path}/compare${mode === 'compare' ? '?' + params : suffix}`}>Compare versions</NavLink>
          <NavLink to={`${path}/history${suffix}`}>History</NavLink>
        </nav>
      </header>
      <VersionRail article={article} current={version} group={group} mode={mode} follows={follows} />
      <AppearanceRail />
      <div className='article-main'>
        {isIssueId(requested) && !versionFor(article, requested) && (
          <p className='choose-note'>
            This edition isn't available for this revision in your browser. Showing {selected === 'baseline' ? 'Wikipedia' : 'your next available edition'}.
          </p>
        )}
        {params.has('oldid') && (
          <p className='revision-notice'>
            Viewing Wikipedia revision {article.baseline.wikipediaRevision}.{' '}
            <Link to={path + '?full=1&v=baseline'} onClick={() => retryArticle(article.title, true)}>
              Latest article
            </Link>
          </p>
        )}
        <SavedForArticle article={article} />
        {mode === 'read' && <ReadView key={version.cid} article={article} version={version} group={group} onEdit={setDraft} />}
        {draft && <PassageEditor passage={draft} onClose={() => setDraft(null)} />}
        {mode === 'compare' && <CompareView article={article} group={group} />}
        {mode === 'history' && <Activity key={article.title} title={article.title} revision={article.baseline.wikipediaRevision} />}
        {mode === 'history' && <HistoryView article={article} version={version} group={group} />}
      </div>
    </div>
  );
}
