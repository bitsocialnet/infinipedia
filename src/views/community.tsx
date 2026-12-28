import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { CommunityEntry, useWhen, Writer } from '../components/community-entry';
import { DiscussionList } from '../components/discussions';
import { PostStatus, useGroupPost, useProblem } from '../components/community-post';
import { addressPattern, type Entry, type GroupRecord } from '../lib/community/messages';
import { checkGroup, communityId, followCommunity, useCommunities, useCommunityStatus } from '../lib/community/store';
import { useFollows } from '../lib/follows';
import { generalDiscussion } from '../site';

export function GroupStatus({ address }: { address: string }) {
  const { t } = useTranslation();
  const explain = useProblem();
  const when = useWhen();
  const status = useCommunityStatus(address);
  const group = useCommunities().saved.find((saved) => saved.group.address === address)?.group;
  return (
    <div className='edition-status'>
      <p role='status'>
        {status === 'checking' && t('asking_the_group')}
        {status && status !== 'checking' && explain(status) + ' '}
        {status !== 'checking' && group && t('group_updated', { date: when(group.updatedAt) })}
      </p>
      <button type='button' className='text-button' disabled={status === 'checking'} onClick={() => void checkGroup(address, true)}>
        {t('check_for_updates')}
      </button>
    </div>
  );
}

function Decision({ entry, group }: { entry: Entry; group: GroupRecord }) {
  const { t } = useTranslation();
  const { account, busy, result, send } = useGroupPost();
  const [rejecting, setRejecting] = useState(false);
  async function decide(approved: boolean, reason = '') {
    const answer = await send({ type: 'decide', address: group.address, post: entry.post, approved, reason, account: account!.revision });
    // The group's node republishes its record about every twenty seconds.
    if (answer?.receipt) window.setTimeout(() => void checkGroup(group.address, true), 30_000);
  }
  function reject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void decide(false, String(new FormData(event.currentTarget).get('reason') ?? '').trim());
  }
  if (result?.receipt) return <p role='status'>{t('decision_sent')}</p>;
  return (
    <div className='decision'>
      {rejecting ? (
        <form onSubmit={reject}>
          <label>
            {t('reason_for_the_writer')}
            <input name='reason' maxLength={300} autoFocus />
          </label>
          <button type='submit' className='fork-primary' disabled={busy}>
            {t('reject')}
          </button>
          <button type='button' className='text-button' disabled={busy} onClick={() => setRejecting(false)}>
            {t('cancel')}
          </button>
        </form>
      ) : (
        <>
          <button type='button' className='fork-primary' disabled={busy} onClick={() => void decide(true)}>
            {t('approve')}
          </button>
          <button type='button' className='text-button' disabled={busy} onClick={() => setRejecting(true)}>
            {t('reject')}
          </button>
        </>
      )}
      <PostStatus busy={busy} result={result} waiting='' live='' />
    </div>
  );
}

function Entries({ entries, group, decide }: { entries: Entry[]; group: GroupRecord; decide?: boolean }) {
  return (
    <ul className='community-entries'>
      {entries.map((entry) => (
        <li key={entry.post}>
          <CommunityEntry entry={entry} group={group.address}>
            {decide && <Decision entry={entry} group={group} />}
          </CommunityEntry>
        </li>
      ))}
    </ul>
  );
}

function Group({ group }: { group: GroupRecord }) {
  const { t } = useTranslation();
  const { account } = useGroupPost();
  const following = useFollows().includes(communityId(group.address));
  const of = (standing: Entry['standing']) => group.entries.filter((entry) => entry.standing === standing);
  const [waiting, published, open] = [of('waiting'), of('published'), of('open')];
  const editors = Object.entries(group.editors);
  const editor = !!account && account.address in group.editors;
  // The general discussion takes no edits, so it has no point of view to add.
  const edits = group.address !== generalDiscussion.address;
  const topics = group.topics.filter(({ standing }) => standing !== 'waiting').map((topic) => ({ group, topic }));
  return (
    <div className='page community'>
      <title>{`${group.title} – Infinipedia`}</title>
      <nav className='breadcrumb'>
        <Link to='/groups'>{t('points_of_view')}</Link>
      </nav>
      <h1>{group.title}</h1>
      {group.description && <p className='lede'>{group.description}</p>}
      <div className='community-actions'>
        {edits && (
          <button type='button' className={following ? 'text-button' : 'fork-primary'} onClick={() => followCommunity(group.address)}>
            {following ? t('remove_from_my_points_of_view') : t('add_to_my_points_of_view')}
          </button>
        )}
        <GroupStatus address={group.address} />
      </div>
      {edits && editor && <p className='choose-note'>{t('you_edit_this_group')}</p>}
      {edits && (
        <>
          <h2>{t('published')}</h2>
          {published.length ? <Entries entries={published} group={group} /> : <p>{t('nothing_published_yet')}</p>}
        </>
      )}
      {(topics.length > 0 || !edits) && (
        <>
          <h2>{t('recent_discussions')}</h2>
          {topics.length ? <DiscussionList items={topics} everywhere /> : <p>{t('no_discussions_yet')}</p>}
        </>
      )}
      {edits && (waiting.length > 0 || editor) && (
        <>
          <h2>{t('waiting_for_approval', { number: waiting.length })}</h2>
          {waiting.length ? <Entries entries={waiting} group={group} decide={editor} /> : <p>{t('no_proposals_waiting')}</p>}
        </>
      )}
      {edits && !group.approval && <p>{t('group_without_approval')}</p>}
      {open.length > 0 && (
        <>
          <h2>{t('not_reviewed')}</h2>
          <p>{t('not_reviewed_explanation')}</p>
          <Entries entries={open} group={group} />
        </>
      )}
      {edits && (
        <>
          <h2>{t('suggest_your_own')}</h2>
          <p>{t('suggest_explanation')}</p>
        </>
      )}
      <details>
        <summary>{t('editors_and_rules', { number: editors.length })}</summary>
        <ul>
          {editors.map(([address, role]) => (
            <li key={address}>
              <Writer address={address} /> · {t('role_' + role)}
            </li>
          ))}
        </ul>
        {group.rules.length > 0 && (
          <ol>
            {group.rules.map((rule, index) => (
              <li key={index}>{rule}</li>
            ))}
          </ol>
        )}
        <p>{t('public_address')}</p>
        <code>{group.address}</code>
      </details>
    </div>
  );
}

export function CommunityPage() {
  const { t } = useTranslation();
  const address = useParams().address ?? '';
  const valid = addressPattern.test(address);
  const { ready, saved } = useCommunities();
  const group = saved.find((entry) => entry.group.address === address)?.group;
  const status = useCommunityStatus(address);
  useEffect(() => {
    if (valid) void checkGroup(address, true);
  }, [address, valid]);
  if (!valid)
    return (
      <section className='status'>
        <h1>{t('not_a_group_address')}</h1>
        <p>{t('group_address_hint')}</p>
        <Link to='/groups'>{t('points_of_view')}</Link>
      </section>
    );
  if (group) return <Group group={group} />;
  return (
    <section className='status'>
      <title>Infinipedia</title>
      <h1>{!ready || !status || status === 'checking' ? t('asking_the_group') : t('group_not_found')}</h1>
      {!ready || !status || status === 'checking' ? <p>{t('first_contact_note')}</p> : <GroupStatus address={address} />}
      <p>
        <code>{address}</code>
      </p>
    </section>
  );
}
