import { localizeError } from '../lib/translations';
import i18next from 'i18next';
import { useTranslation } from 'react-i18next';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { useCatalog } from '../lib/catalog';
import { checkIssue, removeIssue, useIssues, useIssueStatus, type Installed } from '../lib/issue-store';
import { Link } from 'react-router-dom';
import { EditionStatus } from '../components/planetary-desk';
import { planetaryTitles } from '../data/planetary-baselines';
import { editorialGroupIds, isCommunityId, type Group } from '../data/groups';
import { guides } from '../data/guides';
import { pathForTitle } from '../lib/article';
import { moveFollow, resetFollows, toggleFollow, useFollows } from '../lib/follows';
import { Stripes } from '../components/text';
import { OpenGroup, ProviderSettings } from '../components/providers';
import { repository } from '../site';
import { GroupStatus } from './community';

function writerLine(group: Group) {
  if (group.writer === 'publisher') return i18next.t('signed_reader_edition');
  if (group.writer === 'community') return i18next.t('bitsocial_community');
  if (group.writer === 'guide') return i18next.t('included_with_infinipedia_ai_assisted');
  if (group.writer === 'edition') return i18next.t('signed_editorial_group_ai_assisted_first_issue');
  return i18next.t('english_wikipedia');
}

function SavedIssue({ entry }: { entry: Installed }) {
  const { t } = useTranslation();
  const { issue, mine } = entry;
  const status = useIssueStatus(issue.id);
  const following = useFollows().includes(issue.id);
  const [failed, setFailed] = useState(false);
  const { index } = issue;
  return (
    <div className='edition-status'>
      <p>
        <Link to={'/edition/' + issue.token}>
          {t('issue_number', { number: index.earlier.length + 1 })} ·{' '}
          {issue.selections.length === 1 ? t('1_article') : t('article_number', { number: issue.selections.length })}
        </Link>{' '}
        · {t('key_digest', { digest: index.publicKey.slice(0, 8) })}
      </p>
      {mine ? (
        <Link to='/publish'>{t('prepare_next_issue')}</Link>
      ) : index.feed ? (
        <>
          <p>
            {following ? t('checks_for_updates_at') : t('following_will_check_for_updates_at')}{' '}
            <a rel='noreferrer' href={index.feed}>
              {index.feed}
            </a>
          </p>
          {following && (
            <>
              <p role='status'>
                {status === 'current' && t('this_is_the_latest_issue_at_the')}
                {status === 'checking' && t('checking_for_updates')}
                {status === 'updated' && t('updated_to_a_new_signed_issue')}
                {status === 'unavailable' && t('update_unavailable_or_unverified_keeping_the_last')}
              </p>
              <button type='button' className='text-button' disabled={status === 'checking'} onClick={() => void checkIssue(issue, true)}>
                {t('check_for_new_issue')}
              </button>
            </>
          )}
        </>
      ) : (
        <p>{t('open_a_new_link_from_this_publisher')}</p>
      )}
      {!following && !mine && (
        <p>
          <button
            type='button'
            className='text-button'
            onClick={() => {
              if (window.confirm(t('remove_issues', { name: index.name }))) void removeIssue(issue.id).catch(() => setFailed(true));
            }}
          >
            {t('remove_saved_issues')}
          </button>
        </p>
      )}
      {failed && <p role='alert'>{t('could_not_remove_these_issues_try_again')}</p>}
    </div>
  );
}

function GroupCard({ group, children }: { group: Group; children?: ReactNode }) {
  const { t } = useTranslation();
  const saved = useIssues().entries.find((entry) => entry.issue.id === group.id);
  const titles = group.id === 'planetary' ? planetaryTitles : [];
  return (
    <li className='group-card' style={{ '--pigment': group.pigment } as CSSProperties}>
      <Stripes ids={[group.id]} />
      <div className='group-body'>
        <h3>{group.name}</h3>
        <p className='group-writer'>{writerLine(group)}</p>
        <p>{group.description}</p>
        {group.id === 'planetary' && <EditionStatus />}
        {saved && <SavedIssue entry={saved} />}
        {isCommunityId(group.id) && (
          <>
            <GroupStatus address={group.id.slice('community-'.length)} />
            <Link to={'/group/' + group.id.slice('community-'.length)}>{t('open_group_page')}</Link>
          </>
        )}
        {group.id === 'guides' && (
          <p>
            <Link to='/discover'>{t('sourced_openings', { number: guides.length })}</Link>
          </p>
        )}
        {titles.length > 0 && (
          <p className='group-titles'>
            {t('publishes_its_own_version_of')}{' '}
            {titles.map((title, index) => (
              <span key={title}>
                {index > 0 && ', '}
                <Link to={`/wiki/${pathForTitle(title)}?v=${group.id}`}>{title}</Link>
              </span>
            ))}
            .
          </p>
        )}
      </div>
      {children && <div className='group-actions'>{children}</div>}
    </li>
  );
}

export function GroupsPage() {
  const { t } = useTranslation();
  const groups = useCatalog();
  const { ready, error, entries } = useIssues();
  const follows = useFollows().filter((id) => groups[id]);
  const others = [...entries.map((e) => e.issue.id), ...editorialGroupIds].filter((id) => !follows.includes(id));

  return (
    <div className='groups-page'>
      <title>{t('groups_you_follow_infinipedia')}</title>
      <h1>{t('groups_you_follow')}</h1>
      <p className='groups-lede'>{t('on_every_article_you_read_the_version')}</p>

      <p>
        <Link to='/publish'>{entries.some((entry) => entry.mine) ? t('prepare_your_next_issue') : t('create_an_edition')}</Link>
      </p>
      {!ready && <p role='status'>{t('checking_saved_editions')}</p>}
      {!!error && <p role='alert'>{localizeError(error)}</p>}
      <h2>{t('in_order_of_preference')}</h2>
      {follows.length === 0 ? (
        <p className='groups-empty'>{t('you_follow_no_groups_so_every_article')}</p>
      ) : (
        <ol className='group-list'>
          {follows.map((id, index) => (
            <GroupCard key={id} group={groups[id]}>
              <button type='button' onClick={() => moveFollow(id, -1)} disabled={index === 0} aria-label={t('move_up', { name: groups[id].name })}>
                {t('move_up_label')}
              </button>
              <button type='button' onClick={() => moveFollow(id, 1)} disabled={index === follows.length - 1} aria-label={t('move_down', { name: groups[id].name })}>
                {t('move_down_label')}
              </button>
              <button type='button' onClick={() => toggleFollow(id)} aria-label={t('unfollow_name', { name: groups[id].name })}>
                {t('unfollow')}
              </button>
            </GroupCard>
          ))}
        </ol>
      )}
      <ul className='group-list group-list-fallback'>
        <GroupCard group={groups.baseline}>
          <p className='group-fixed'>{t('always_last')}</p>
        </GroupCard>
      </ul>
      {follows.length > 0 && (
        <button type='button' className='text-button' onClick={resetFollows}>
          {t('reset_to_the_default_list')}
        </button>
      )}

      {others.length > 0 && (
        <section>
          <h2>{t('other_groups')}</h2>
          <ul className='group-list'>
            {others.map((id) => (
              <GroupCard key={id} group={groups[id]}>
                <button type='button' className='button-follow' onClick={() => toggleFollow(id)} aria-label={t('follow_name', { name: groups[id].name })}>
                  {t('follow')}
                </button>
              </GroupCard>
            ))}
          </ul>
        </section>
      )}

      <section className='join-group'>
        <h2>{t('open_a_bitsocial_group')}</h2>
        <p>{t('bitsocial_group_explanation')}</p>
        <OpenGroup />
        <p>
          <a href={repository + '/blob/master/docs/groups.md'}>{t('start_your_own_group')}</a>
        </p>
      </section>
      <ProviderSettings />
    </div>
  );
}
