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
  const from = left.baseline.wikipediaRevision;
  const to = right.baseline.wikipediaRevision;
  const rows = useMemo(() => compareBlocks(left.versions.at(-1)!.blocks, right.versions.at(-1)!.blocks, 600), [left, right]);
  const count = rows?.filter((row) => row.type === 'changed').length;
  return (
    <>
      <div className='revision-pair'>
        <span>
          <del>Before</del> <a href={wikipediaRevisionUrl(from)}>Revision {from}</a>
        </span>
        <span>
          <ins>After</ins> <a href={wikipediaRevisionUrl(to)}>Revision {to}</a>
        </span>
      </div>
      <p className='change-count'>
        {!rows
          ? 'This comparison is too large for the reader. Open the full diff below.'
          : count
            ? count === 1
              ? 'One changed passage.'
              : count + ' changed passages.'
            : 'The extracted paragraphs and headings match.'}{' '}
        Text by English Wikipedia contributors. The full diff also covers markup, images, citations and tables.
      </p>
      <div className='version-actions'>
        <a href={wikiDiff(from, to)}>Full Wikipedia diff</a>
        <CopyPage label='Copy comparison link' />
        <MarkReviewed title={left.title} from={from} to={to} />
      </div>
      {!!count && rows && <CompareRows rows={rows} />}
      <div className='version-actions'>
        <Link to={'/wiki/' + pathForTitle(right.title) + '?oldid=' + to + '&v=baseline'}>Read this revision</Link>
        <Link to={'/wiki/' + pathForTitle(right.title) + '?oldid=' + to + '&v=baseline&edit=1'}>Write a version</Link>
        <Link to='/library'>Library</Link>
      </div>
    </>
  );
}

function Revisions({ title, from, to }: { title: string; from: number; to: number }) {
  const [, refresh] = useState(0);
  const earlier = loadArticle(title, true, from);
  const later = loadArticle(title, true, to);
  const left = use(earlier);
  const right = use(later);
  if (left.status !== 'ok' || right.status !== 'ok')
    return (
      <div role='status'>
        <p>Could not load both Wikipedia revisions. Check the revision numbers or try again.</p>
        <button
          className='text-button'
          type='button'
          onClick={() => {
            if (left.status !== 'ok') retryArticle(title, true, from);
            if (right.status !== 'ok') retryArticle(title, true, to);
            refresh((n) => n + 1);
          }}
        >
          Try again
        </button>{' '}
        · <a href={wikiDiff(from, to)}>Open Wikipedia</a>
      </div>
    );
  if (left.article.title !== title || right.article.title !== title)
    return (
      <p role='alert'>
        These revisions do not both belong to this title. <a href={wikiDiff(from, to)}>Check on Wikipedia</a>
      </p>
    );
  return <Diff left={left.article} right={right.article} />;
}

export function ChangesPage() {
  const title = titleFromPath(useParams().title ?? '');
  const [params] = useSearchParams();
  const from = revisionId(params.get('from'));
  const to = revisionId(params.get('to'));
  return (
    <article className='wiki-changes'>
      <title>{title + ' changes – Infinipedia'}</title>
      <Link to={'/wiki/' + pathForTitle(title) + '/history'}>{title} history</Link>
      <h1>Changes to {title}</h1>
      {from && to && from !== to ? (
        <Suspense fallback={<p role='status'>Comparing Wikipedia revisions…</p>}>
          <Revisions title={title} from={from} to={to} key={title + ':' + from + ':' + to} />
        </Suspense>
      ) : (
        <p role='alert'>Use two different revision numbers to compare changes.</p>
      )}
    </article>
  );
}
