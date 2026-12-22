import { Suspense, use, useMemo, useState } from 'react';
import { Link, NavLink, useParams, useSearchParams } from 'react-router-dom';
import { CompareView } from '../components/compare-view';
import { HistoryView } from '../components/history-view';
import { ReadView } from '../components/read-view';
import { VersionRail } from '../components/version-rail';
import { planetaryTitles } from '../data/planetary-baselines';
import { groups, type GroupId } from '../data/groups';
import { loadArticle, pathForTitle, retryArticle, titleFromPath, versionFor, type Article } from '../lib/article';
import { useEdition } from '../lib/edition-store';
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
  const full = params.get('full') === '1';
  const [, refresh] = useState(0);
  const result = use(loadArticle(title, full));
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
            retryArticle(title, full);
            refresh((value) => value + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  }
  return <ArticleView article={result.article} mode={mode} />;
}

// The version a reader sees by default: the first group they follow that publishes one, then the baseline.
export function defaultGroup(article: Article, follows: GroupId[]): GroupId {
  return follows.find((group) => versionFor(article, group)) ?? 'baseline';
}

function ArticleView({ article: base, mode }: { article: Article; mode: Mode }) {
  const { edition, status } = useEdition();
  const article = useMemo(() => withEdition(base, edition), [base, edition]);
  const follows = useFollows();
  const [params] = useSearchParams();
  const requested = ((mode === 'compare' && params.get('b')) || params.get('v')) as GroupId | null;
  const preferred = requested ?? follows.find((id) => id === 'planetary' || versionFor(article, id));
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
  const selected = requested && Object.hasOwn(groups, requested) && versionFor(article, requested) ? requested : defaultGroup(article, follows);
  const group = mode === 'compare' && selected === 'baseline' && !params.has('b') ? article.versions[0].groups[0] : selected;
  const version = versionFor(article, group)!;
  const path = `/wiki/${pathForTitle(article.title)}`;
  const query = new URLSearchParams();
  if (params.get('full') === '1') query.set('full', '1');
  if (requested || mode === 'compare') query.set('v', group);
  const suffix = query.size ? '?' + query : '';

  return (
    <div className='article-layout'>
      <title>{`${article.title} – Infinipedia`}</title>
      <header className='article-header'>
        <h1>{article.title}</h1>
        <nav className='tabs' aria-label='Article views'>
          <NavLink to={`${path}${suffix}`} end>
            Read
          </NavLink>
          <NavLink to={`${path}/compare${mode === 'compare' ? '?' + params : suffix}`}>Compare versions</NavLink>
          <NavLink to={`${path}/history${suffix}`}>History</NavLink>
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
