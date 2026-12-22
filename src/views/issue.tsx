import { useState } from 'react';
import { Link, useLoaderData, useLocation, type LoaderFunctionArgs } from 'react-router-dom';
import { ShareLink } from '../components/share-link';
import { formatDate } from '../components/text';
import { readIssue, succeeds, type Issue } from '../lib/issue';
import { keepIssue, useIssues } from '../lib/issue-store';
import { toggleFollow, useFollows } from '../lib/follows';
import { pathForTitle } from '../lib/article';
import { shortCid } from '../lib/cid';
import { fileUrl } from '../lib/link';

export async function loadIssue({ params }: LoaderFunctionArgs) {
  try {
    return await readIssue(params.token!);
  } catch {
    return null;
  }
}

function IssueReader({ issue }: { issue: Issue }) {
  const { entries, ready } = useIssues();
  const installed = entries.find((entry) => entry.issue.id === issue.id);
  const following = useFollows().includes(issue.id);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { state } = useLocation();
  const { index, token, cid, selections, id } = issue;
  const current = installed?.issue.cid === cid;
  const newer = installed && !current && succeeds(issue, installed.issue);
  const older = installed && !current && !newer;
  const mine = installed?.mine;
  const number = index.earlier.length + 1;

  async function follow() {
    setBusy(true);
    setError('');
    try {
      await keepIssue(issue);
      if (!following) toggleFollow(id);
    } catch (cause) {
      setError(cause instanceof Error && cause.constructor === Error ? cause.message : 'Could not save this edition. Check site storage in this browser.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className='issue'>
      <title>{index.name + ' · Issue ' + number + ' – Infinipedia'}</title>
      <header>
        <p className='issue-meta'>
          Signed edition · Issue {number} · {formatDate(index.issuedAt)}
        </p>
        <h1>{index.name}</h1>
        <p className='publisher-intro'>{index.principles}</p>
        <div className='version-actions'>
          {older && <Link to={'/edition/' + installed.issue.token}>Open the issue saved in this browser</Link>}
          {!older && (!following || !current) && (
            <button type='button' disabled={!ready || busy} className='fork-primary' onClick={() => void follow()}>
              {newer ? (following ? 'Use issue ' + number : 'Follow from issue ' + number) : 'Follow ' + index.name}
            </button>
          )}
          {current && following && <Link to='/groups'>Following · Manage in Groups</Link>}
          {current && mine && <Link to='/publish'>Prepare next issue</Link>}
          <details className='issue-identity'>
            <summary>Publisher identity</summary>
            <p>The issue is signed by the key below. Anyone can choose a display name. Each contributor signs their own changes.</p>
            <code>{index.publicKey}</code>
            <p>Issue ID</p>
            <code>{cid}</code>
            {!!index.earlier.length && <p>Previous issue · {shortCid(index.earlier.at(-1)!)}</p>}
          </details>
        </div>
        {older ? (
          <p>This issue is older or has a different history. Your saved copy stays in place.</p>
        ) : (
          <>
            {index.feed && !mine ? (
              <p className='issue-info'>
                Following checks this public file for signed updates when you visit Infinipedia. The host receives your request.{' '}
                <a href={index.feed} target='_blank' rel='noreferrer'>
                  {index.feed}
                </a>
              </p>
            ) : (
              <p className='issue-info'>
                {index.feed ? 'Publish new issues at the same update address.' : 'Updates travel by link. Open the publisher’s next issue to update your copy.'} Following
                gives this edition priority on matching articles.
              </p>
            )}
          </>
        )}
        {state?.temporary && (
          <p className='choose-note'>Signed with a temporary key. You can only sign another issue with this identity until you reload or close this tab.</p>
        )}
        {error && <p role='alert'>{error}</p>}
        <ShareLink label='Share this issue' file={mine && current && index.feed ? undefined : { issue: token }} />
        {mine && current && index.feed && (
          <details className='issue-file' open>
            <summary>Publish updates</summary>
            <p>
              <a href={fileUrl({ issue: token })} download={index.feed.split('/').at(-1)}>
                Download signed JSON
              </a>{' '}
              and put it at your public address. Replace that file when you release a new issue. Nothing has been uploaded.
            </p>
            <code>{index.feed}</code>
          </details>
        )}
      </header>
      <h2 className='issue-heading'>{selections.length === 1 ? 'In this issue' : selections.length + ' articles in this issue'}</h2>
      {selections.map(({ passage, token: link, cid: selectionId }) => {
        const edit = passage.edits.at(-1)!;
        const { title, live } = passage.original;
        return (
          <section className='issue-entry' key={selectionId}>
            <div>
              <h2>
                <Link to={'/v/' + link}>{title}</Link>
              </h2>
              <p>By {edit.author}</p>
            </div>
            <div>
              <p>{edit.wording}</p>
              <p>{edit.reason}</p>
              <div className='version-actions'>
                <Link to={'/v/' + link}>Review changes</Link>
                <a href={edit.source} rel='ugc noreferrer'>
                  Source at {new URL(edit.source).hostname}
                </a>
                {current && <Link to={'/wiki/' + pathForTitle(title) + '?v=' + id + (live ? '&full=1' : '')}>Read in article</Link>}
              </div>
            </div>
          </section>
        );
      })}
      {current && !!installed.past.length && (
        <details className='issue-file'>
          <summary>Previous issues saved here</summary>
          <ul>
            {installed.past.map((link, i) => (
              <li key={i}>
                <Link to={'/edition/' + link}>Open earlier issue {i + 1 === 1 ? '(most recent)' : ''}</Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

export function IssuePage() {
  const issue = useLoaderData<typeof loadIssue>();
  if (!issue)
    return (
      <section className='status'>
        <h1>This edition could not be verified</h1>
        <p>Check the full link and that this browser supports signing and compression.</p>
        <Link to='/groups'>Groups you follow</Link>
      </section>
    );
  return <IssueReader issue={issue} key={issue.cid} />;
}
