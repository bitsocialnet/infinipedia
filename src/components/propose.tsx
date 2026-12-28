import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { versionPost } from '../lib/community/post';
import { communityId, useCommunities } from '../lib/community/store';
import { useFollows } from '../lib/follows';
import type { Passage } from '../lib/passage';
import { generalDiscussion } from '../site';
import { OpenGroup } from './providers';
import { AccountGate, GroupQuestion, PostStatus, useGroupPost } from './community-post';

export function Propose({ passage, token }: { passage: Passage; token: string }) {
  const { t } = useTranslation();
  const { saved } = useCommunities();
  const follows = useFollows();
  const { account, busy, question, result, send, answered } = useGroupPost();
  const [chosen, setChosen] = useState('');
  // Following comes first, then groups opened during this visit.
  const groups = saved
    .map(({ group }) => group)
    .filter(({ address }) => address !== generalDiscussion.address)
    .sort((a, b) => Number(follows.includes(communityId(b.address))) - Number(follows.includes(communityId(a.address))));
  const group = groups.find(({ address }) => address === chosen) ?? groups[0];
  const sent = group?.entries.some((entry) => entry.token === token);
  return (
    <details className='fork-detail propose'>
      <summary>{t('suggest_to_a_community')}</summary>
      {!group ? (
        <>
          <p>{t('open_a_group_first')}</p>
          <OpenGroup />
        </>
      ) : (
        <AccountGate reason={t('propose_needs_a_key')}>
          <label>
            {t('community')}
            <select value={group.address} disabled={busy} onChange={(event) => setChosen(event.target.value)}>
              {groups.map(({ address, title }) => (
                <option key={address} value={address}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <p>{t('proposal_is_public')}</p>
          {sent ? (
            <p>{t('already_in_this_group')}</p>
          ) : (
            <button
              type='button'
              className='fork-primary'
              disabled={busy}
              onClick={() => void send({ type: 'propose', address: group.address, ...versionPost(passage, token), account: account!.revision })}
            >
              {t('send_proposal')}
            </button>
          )}
          {question && <GroupQuestion question={question} answered={answered} />}
          {!question && <PostStatus busy={busy} result={result} waiting={t('proposal_waiting')} live={t('proposal_live')} />}
          <p>
            <Link to={'/group/' + group.address}>{t('open_group_page')}</Link>
          </p>
        </AccountGate>
      )}
    </details>
  );
}
