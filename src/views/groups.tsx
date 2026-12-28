import { localizeError } from '../lib/translations';
import { useTranslation } from 'react-i18next';
import { useState, type ReactNode } from 'react';
import { useCatalog } from '../lib/catalog';
import { checkIssue, removeIssue, useIssues, useIssueStatus, type Installed } from '../lib/issue-store';
import { Link } from 'react-router-dom';
import { EditionStatus } from '../components/planetary-desk';
import { editorialGroupIds, isCommunityId, type GroupId } from '../data/groups';
import { openFirst, toggleFollow, useFollows } from '../lib/follows';
import { OpenGroup, ProviderSettings } from '../components/providers';
import { followCommunity } from '../lib/community/store';
import { repository } from '../site';

function Collection({ entry: { issue, mine } }: { entry: Installed }) {
  const { t } = useTranslation();
  const status = useIssueStatus(issue.id);
  const following = useFollows().includes(issue.id);
  const [failed, setFailed] = useState(false);
  const { index } = issue;
  return (
    <>
      <Link to={'/edition/' + issue.token}>{t('open')}</Link>
      {!mine && index.feed && following && (
        <button type='button' className='text-button' disabled={status === 'checking'} onClick={() => void checkIssue(issue, true)}>
          {t('check_for_updates')}
        </button>
      )}
      <button
        type='button'
        className='text-button'
        aria-label={t('remove_title', { title: index.name })}
        onClick={() => {
          if (!window.confirm(t('remove_collection', { name: index.name }))) return;
          if (following) toggleFollow(issue.id);
          if (!mine) void removeIssue(issue.id).catch(() => setFailed(true));
        }}
      >
        {t('remove')}
      </button>
      {!mine && index.feed && following && (
        <span role='status'>
          {status === 'current' && t('up_to_date')}
          {status === 'checking' && t('checking_for_updates')}
          {status === 'updated' && t('updated')}
          {status === 'unavailable' && t('update_unavailable_or_unverified_keeping_the_last')}
        </span>
      )}
      {failed && <span role='alert'>{t('could_not_remove_these_issues_try_again')}</span>}
    </>
  );
}

export function GroupsPage() {
  const { t } = useTranslation();
  const catalog = useCatalog();
  const { ready, error, entries } = useIssues();
  const follows = useFollows().filter((id) => catalog[id]);
  const first = follows[0] ?? 'baseline';
  const communities = follows.filter(isCommunityId);

  const choice = (id: GroupId, tools?: ReactNode) => {
    const { name, description } = catalog[id];
    return (
      <li key={id}>
        <label>
          <input type='radio' name='opens-first' checked={first === id} onChange={() => openFirst(id)} />
          <span>
            <strong>{name}</strong>
            {description && <small>{description}</small>}
          </span>
        </label>
        {tools && <div className='view-tools'>{tools}</div>}
      </li>
    );
  };

  return (
    <div className='page groups-page'>
      <title>{`${t('points_of_view')} – Infinipedia`}</title>
      <h1>{t('points_of_view')}</h1>
      <p className='lede'>{t('choose_which_opens_first_explanation')}</p>
      {!ready && <p role='status'>{t('checking_saved_editions')}</p>}
      {!!error && <p role='alert'>{localizeError(error)}</p>}
      <fieldset className='view-choices'>
        <legend className='visually-hidden'>{t('choose_which_opens_first')}</legend>
        <ul>
          {(['baseline', ...editorialGroupIds] as GroupId[]).map((id) => choice(id))}
          {communities.map((id) => {
            const address = id.slice('community-'.length);
            return choice(
              id,
              <>
                <Link to={'/group/' + address}>{t('open')}</Link>
                <button type='button' className='text-button' aria-label={t('remove_title', { title: catalog[id].name })} onClick={() => followCommunity(address)}>
                  {t('remove')}
                </button>
              </>,
            );
          })}
          {entries.map((entry) => choice(entry.issue.id, <Collection entry={entry} />))}
        </ul>
      </fieldset>

      <section>
        <h2>{t('add_a_community')}</h2>
        <p>{t('community_explanation')}</p>
        <OpenGroup />
        <p>
          <a href={repository + '/blob/master/docs/groups.md'}>{t('start_your_own_community')}</a>
        </p>
      </section>
      <ProviderSettings />
      <details className='fork-detail'>
        <summary>{t('planetary_desk_updates')}</summary>
        <EditionStatus />
      </details>
    </div>
  );
}
