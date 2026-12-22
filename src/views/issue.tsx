import { localizeError } from '../lib/translations';
import { useTranslation, Trans } from 'react-i18next';
import { useState } from 'react';
import { Link, useLoaderData, useLocation, type LoaderFunctionArgs } from 'react-router-dom';
import { ShareLink } from '../components/share-link';
import { SignatureDetails } from '../components/signature-details';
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
  const { t } = useTranslation();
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
      setError(cause instanceof Error && cause.constructor === Error ? cause.message : t('could_not_save_this_edition_check_site'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className='issue'>
      <title>{t('issue_title', { name: index.name, number })}</title>
      <header>
        <p className='issue-meta'>{t('signed_issue', { number, date: formatDate(index.issuedAt) })}</p>
        <h1>{index.name}</h1>
        <p className='publisher-intro'>{index.principles}</p>
        <div className='version-actions'>
          {older && <Link to={'/edition/' + installed.issue.token}>{t('open_the_issue_saved_in_this_browser')}</Link>}
          {!older && (!following || !current) && (
            <button type='button' disabled={!ready || busy} className='fork-primary' onClick={() => void follow()}>
              {newer ? (following ? t('use_issue', { number }) : t('follow_from', { number })) : t('follow_name', { name: index.name })}
            </button>
          )}
          {current && following && <Link to='/groups'>{t('following_manage_in_groups')}</Link>}
          {current && mine && <Link to='/publish'>{t('prepare_next_issue')}</Link>}
          <SignatureDetails className='issue-identity' summary={t('publisher_identity')} description={t('the_issue_is_signed_by_the_key')} publicKey={index.publicKey}>
            <p>{t('issue_id')}</p>
            <code>{cid}</code>
            {!!index.earlier.length && <p>{t('previous_issue', { id: shortCid(index.earlier.at(-1)!) })}</p>}
          </SignatureDetails>
        </div>
        {state?.temporary ? (
          <p className='choose-note'>{t('one_off_issue_copy_the_link_or')}</p>
        ) : older ? (
          <p>{t('this_issue_is_older_or_has_a')}</p>
        ) : (
          <>
            {index.feed && !mine ? (
              <p className='issue-info'>
                {t('following_checks_this_public_file_for_signed')}{' '}
                <a href={index.feed} target='_blank' rel='noreferrer'>
                  {index.feed}
                </a>
              </p>
            ) : (
              <p className='issue-info'>
                {index.feed ? t('publish_new_issues_at_the_same_update') : t('updates_travel_by_link_open_the_publishers')}{' '}
                {t('following_gives_this_edition_priority_on_matching')}
              </p>
            )}
          </>
        )}
        {error && <p role='alert'>{localizeError(error)}</p>}
        <ShareLink label={t('share_this_issue')} file={mine && current && index.feed ? undefined : { issue: token }} />
        {mine && current && index.feed && (
          <details className='issue-file' open>
            <summary>{t('publish_updates')}</summary>
            <p>
              <Trans i18nKey='download_issue' components={{ download: <a href={fileUrl({ issue: token })} download={index.feed.split('/').at(-1)} /> }} />
            </p>
            <code>{index.feed}</code>
          </details>
        )}
      </header>
      <h2 className='issue-heading'>{selections.length === 1 ? t('in_this_issue') : t('issue_articles', { number: selections.length })}</h2>
      {selections.map(({ passage, token: link, cid: selectionId }) => {
        const edit = passage.edits.at(-1)!;
        const { title, live } = passage.original;
        return (
          <section className='issue-entry' key={selectionId}>
            <div>
              <h2>
                <Link to={'/v/' + link}>{title}</Link>
              </h2>
              <p>{t('by_author', { author: edit.author })}</p>
            </div>
            <div>
              <p>{edit.wording}</p>
              <p>{edit.reason}</p>
              <div className='version-actions'>
                <Link to={'/v/' + link}>{t('review_changes')}</Link>
                <a href={edit.source} rel='ugc noreferrer'>
                  {t('source_at', { host: new URL(edit.source).hostname })}
                </a>
                {current && <Link to={'/wiki/' + pathForTitle(title) + '?v=' + id + (live ? '&full=1' : '')}>{t('read_in_article')}</Link>}
              </div>
            </div>
          </section>
        );
      })}
      {current && !!installed.past.length && (
        <details className='issue-file'>
          <summary>{t('previous_issues_saved_here')}</summary>
          <ul>
            {installed.past.map((link, i) => (
              <li key={i}>
                <Link to={'/edition/' + link}>{i === 0 ? t('open_earlier_issue_most_recent') : t('open_earlier_issue')}</Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

export function IssuePage() {
  const { t } = useTranslation();
  const issue = useLoaderData<typeof loadIssue>();
  if (!issue)
    return (
      <section className='status'>
        <h1>{t('this_edition_could_not_be_verified')}</h1>
        <p>{t('check_the_full_link_and_that_this')}</p>
        <Link to='/groups'>{t('groups_you_follow')}</Link>
      </section>
    );
  return <IssueReader issue={issue} key={issue.cid} />;
}
