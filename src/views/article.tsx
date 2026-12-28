import { localizeError } from '../lib/translations';
import { useTranslation } from 'react-i18next';
import { Suspense, use, useMemo, useState, type ReactNode } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Activity } from '../components/activity';
import { CompareView } from '../components/compare-view';
import { Contents } from '../components/contents';
import { DiscussionView } from '../components/discussions';
import { HistoryView } from '../components/history-view';
import { PassageEditor } from '../components/passage-editor';
import { ReadView } from '../components/read-view';
import { Bones, Loading } from '../components/skeleton';
import { ViewPicker } from '../components/view-picker';
import { SaveButton } from '../components/watchlist';
import { isCommunityId, isIssueId, isSavedId, type GroupId } from '../data/groups';
import { guideForTitle } from '../data/guides';
import { planetaryTitles } from '../data/planetary-baselines';
import { loadArticle, pathForTitle, retryArticle, titleFromPath, versionFor, type Article } from '../lib/article';
import { useCommunities, useDiscussions, useShelves } from '../lib/community/store';
import { useEdition } from '../lib/edition-store';
import { withEdition } from '../lib/edition-version';
import { useFollows } from '../lib/follows';
import { useIssues } from '../lib/issue-store';
import { issueShelves, withShelves } from '../lib/issue-version';
import type { Passage } from '../lib/passage';
import { useSavedShelves } from '../lib/saved-views';
import { articleSource, revisionId } from '../lib/wikipedia';

export type Mode = 'read' | 'discussion' | 'compare' | 'history';

export function ArticlePage({ mode }: { mode: Mode }) {
  const title = titleFromPath(useParams().title ?? '');
  return (
    <Suspense key={title} fallback={<ArticleLoading title={title} mode={mode} />}>
      <ArticleLoader title={title} mode={mode} />
    </Suspense>
  );
}

type TabsProps = { title: string; mode: Mode; view?: string; compare?: boolean; children?: ReactNode };

function Tabs({ title, mode, view = '', compare, children }: TabsProps) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const linkTo = articleLinks(title, params);
  const editing = mode === 'read' && params.get('edit') === '1';
  const discussions = useDiscussions(title).length;
  const tab = (name: ReactNode, active: boolean, to: string) => (
    <Link to={to} aria-current={active ? 'page' : undefined}>
      {name}
    </Link>
  );
  return (
    <nav className='tabs' aria-label={t('article_views')}>
      {tab(t('article'), mode === 'read' && !editing, linkTo('', view))}
      {tab(
        <>
          {t('discussion')}
          {discussions > 0 && <small> {discussions}</small>}
        </>,
        mode === 'discussion',
        linkTo('/discussion', view),
      )}
      {compare && tab(t('compare'), mode === 'compare', linkTo('/compare', view))}
      <span className='tabs-end'>
        {tab(t('edit'), editing, linkTo('', [view, 'edit=1'].filter(Boolean).join('&')))}
        {tab(t('history'), mode === 'history', linkTo('/history', view))}
        {children}
      </span>
    </nav>
  );
}

const articleLinks = (title: string, params: URLSearchParams) => {
  const source = articleSource(params).toString();
  return (page: string, query = '') => '/wiki/' + pathForTitle(title) + page + (source || query ? '?' + [source, query].filter(Boolean).join('&') : '');
};

// The title and tabs are real from the start. Only what Wikipedia still has to send is drawn as a skeleton.
function ArticleLoading({ title, mode }: { title: string; mode: Mode }) {
  const { t } = useTranslation();
  return (
    <div className='article-layout'>
      <title>{`${title} – Infinipedia`}</title>
      <header className='article-header'>
        <div className='article-title'>
          <h1>{title}</h1>
          <span className='view-button bone' aria-hidden='true' />
        </div>
        <Tabs title={title} mode={mode} compare={mode === 'compare' || !!guideForTitle(title)}>
          <span className='save-button' aria-hidden='true' />
        </Tabs>
      </header>
      {mode === 'read' && (
        <aside className='rail' aria-hidden='true'>
          <Bones name='contents' />
        </aside>
      )}
      <div className='article-main'>
        <Loading name={mode === 'read' ? 'article' : 'list'} label={t('loading_title', { title })} />
      </div>
    </div>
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
  if (waiting) return <ArticleLoading title={article.title} mode={mode} />;

  const found = requested && versionFor(article, requested);
  const preferred = found ? requested : (first.find((id) => versionFor(article, id)) ?? 'baseline');
  const version = versionFor(article, preferred)!;
  const linkTo = articleLinks(article.title, params);
  const view = requested ? 'v=' + preferred : '';
  const editing = mode === 'read' && params.get('edit') === '1';

  return (
    <div className='article-layout'>
      <title>{`${article.title} – Infinipedia`}</title>
      <header className='article-header'>
        <div className='article-title'>
          <h1>{article.title}</h1>
          <ViewPicker article={article} current={version} shelves={shelves} linkTo={(query) => linkTo('', query)} />
        </div>
        <Tabs title={article.title} mode={mode} view={view} compare={article.versions.length > 1 || mode === 'compare'}>
          <SaveButton key={article.title} title={article.title} revision={article.baseline.wikipediaRevision} />
        </Tabs>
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
        {mode === 'discussion' && <DiscussionView title={article.title} />}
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
