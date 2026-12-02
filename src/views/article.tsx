import { Suspense, use } from 'react';
import { Link, NavLink, useParams, useSearchParams } from 'react-router-dom';
import { CompareView } from '../components/compare-view';
import { HistoryView } from '../components/history-view';
import { ReadView } from '../components/read-view';
import { VersionRail } from '../components/version-rail';
import { groups, type GroupId } from '../data/groups';
import { loadArticle, pathForTitle, titleFromPath, versionFor, type Article } from '../lib/article';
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
  const result = use(loadArticle(title));
  if (result.status === 'missing') {
    return (
      <div className='status'>
        <title>{`${title} – Infinipedia`}</title>
        <h1>{title}</h1>
        <p>Wikipedia has no article with this title, so neither does the baseline. Check the spelling or search for a related title.</p>
        <Link to='/'>Back to search</Link>
      </div>
    );
  }
  if (result.status === 'error') {
    return (
      <div className='status'>
        <title>{`${title} – Infinipedia`}</title>
        <h1>{title}</h1>
        <p>The baseline could not be loaded from Wikipedia: {result.message}. Check your connection and reload the page.</p>
      </div>
    );
  }
  return <ArticleView article={result.article} mode={mode} />;
}

// The version a reader sees by default: the first group they follow that publishes one, then the baseline.
export function defaultGroup(article: Article, follows: GroupId[]): GroupId {
  return follows.find((group) => versionFor(article, group)) ?? 'baseline';
}

function ArticleView({ article, mode }: { article: Article; mode: Mode }) {
  const follows = useFollows();
  const [params] = useSearchParams();
  const requested = params.get('v') as GroupId | null;
  const group = requested && requested in groups && versionFor(article, requested) ? requested : defaultGroup(article, follows);
  const version = versionFor(article, group)!;
  const path = `/wiki/${pathForTitle(article.title)}`;
  const query = requested ? `?v=${requested}` : '';

  return (
    <div className='article-layout'>
      <title>{`${article.title} – Infinipedia`}</title>
      <header className='article-header'>
        <h1>{article.title}</h1>
        <nav className='tabs' aria-label='Article views'>
          <NavLink to={`${path}${query}`} end>
            Read
          </NavLink>
          <NavLink to={`${path}/compare${query}`}>Compare versions</NavLink>
          <NavLink to={`${path}/history${query}`}>History</NavLink>
        </nav>
      </header>
      <VersionRail article={article} current={version} group={group} mode={mode} follows={follows} />
      <div className='article-main'>
        {mode === 'read' && <ReadView key={version.cid} article={article} version={version} group={group} follows={follows} />}
        {mode === 'compare' && <CompareView article={article} group={group} />}
        {mode === 'history' && <HistoryView article={article} version={version} group={group} />}
      </div>
    </div>
  );
}
