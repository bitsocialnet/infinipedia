import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { CommunityEntry, useWhen, Writer } from '../components/community-entry';
import { GroupQuestion, KeyNeeded, PostStatus, useGroupPost, useProblem } from '../components/community-post';
import { askGroup } from '../lib/community/client';
import type { Entry, GroupRecord, Problem, Reply } from '../lib/community/messages';
import { checkGroup, useCommunities, useCommunityStatus } from '../lib/community/store';
import { GroupStatus } from './community';

function ReplyForm({ group, entry, parent, done }: { group: string; entry: Entry; parent: string; done: () => void }) {
  const { t } = useTranslation();
  const { account, busy, question, result, send, answered } = useGroupPost();
  const [text, setText] = useState('');
  if (!account) return <KeyNeeded>{t('reply_needs_a_key')}</KeyNeeded>;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = await send({ type: 'reply', address: group, post: entry.post, parent, content: text.trim(), account: account!.revision });
    if (!answer?.receipt) return;
    setText('');
    window.setTimeout(done, 30_000);
  }
  return (
    <>
      <form className='reply-form' onSubmit={(event) => void submit(event)}>
        <label>
          {t('your_reply')}
          <textarea required rows={3} maxLength={8000} value={text} readOnly={busy} onChange={(event) => setText(event.target.value)} />
        </label>
        <button type='submit' className='fork-primary' disabled={busy || !text.trim()}>
          {t('reply')}
        </button>
      </form>
      {question && <GroupQuestion question={question} answered={answered} />}
      {!question && <PostStatus busy={busy} result={result} waiting={t('reply_waiting')} live={t('reply_sent')} />}
    </>
  );
}

function Discussion({ group, entry }: { group: GroupRecord; entry: Entry }) {
  const { t } = useTranslation();
  const explain = useProblem();
  const when = useWhen();
  const [replies, setReplies] = useState<Reply[]>();
  const [problem, setProblem] = useState<Problem>();
  const [target, setTarget] = useState(entry.post);
  const { address } = group;
  const [round, setRound] = useState(0);
  const load = () => setRound((value) => value + 1);
  useEffect(() => {
    const leaving = new AbortController();
    void askGroup({ type: 'thread', address, post: entry.post }, { signal: leaving.signal }).then((answer) => {
      if (leaving.signal.aborted) return;
      setProblem(answer.problem);
      if (answer.replies) setReplies(answer.replies);
    });
    return () => leaving.abort();
  }, [address, entry.post, round]);
  return (
    <section className='discussion'>
      <h2>{t('discussion')}</h2>
      {!replies && !problem && <p role='status'>{t('loading_replies')}</p>}
      {problem && (
        <p role='alert'>
          {explain(problem)}{' '}
          <button type='button' className='text-button' onClick={load}>
            {t('try_again')}
          </button>
        </p>
      )}
      {replies?.length === 0 && <p>{t('no_replies_yet')}</p>}
      <ol className='replies'>
        {replies?.map((reply) => (
          <li key={reply.cid} style={{ marginInlineStart: reply.depth * 1.25 + 'rem' }}>
            <p className='entry-meta'>
              <Writer address={reply.writer} name={reply.writerName} /> {reply.role && <em>{t('role_' + reply.role)}</em>} · {when(reply.at)}
            </p>
            <p className='reply-text'>{reply.removed ? t('reply_removed') : reply.content}</p>
            {!reply.removed &&
              (target === reply.cid ? (
                <ReplyForm group={address} entry={entry} parent={reply.cid} done={load} />
              ) : (
                <button type='button' className='text-button' onClick={() => setTarget(reply.cid)}>
                  {t('reply')}
                </button>
              ))}
          </li>
        ))}
      </ol>
      {target === entry.post ? (
        <ReplyForm group={address} entry={entry} parent={entry.post} done={load} />
      ) : (
        <button type='button' className='text-button' onClick={() => setTarget(entry.post)}>
          {t('reply_to_the_version')}
        </button>
      )}
    </section>
  );
}

export function ProposalPage() {
  const { t } = useTranslation();
  const { address = '', post = '' } = useParams();
  const group = useCommunities().saved.find((saved) => saved.group.address === address)?.group;
  const status = useCommunityStatus(address);
  const entry = group?.entries.find((item) => item.post === post);
  const missing = !entry;
  useEffect(() => {
    if (missing) void checkGroup(address, true);
  }, [address, missing]);
  if (!group || !entry)
    return (
      <section className='status'>
        <h1>{status === 'checking' || !status ? t('asking_the_group') : t('group_not_found')}</h1>
        <GroupStatus address={address} />
        <Link to={'/group/' + address}>{t('back_to_the_group')}</Link>
      </section>
    );
  return (
    <article className='community community-post'>
      <nav className='breadcrumb'>
        <Link to='/groups'>{t('groups')}</Link> / <Link to={'/group/' + address}>{group.title}</Link>
      </nav>
      <p className={'standing standing-' + entry.standing}>
        {entry.standing === 'published' ? t('standing_published') : entry.standing === 'waiting' ? t('standing_waiting') : t('standing_open')}
      </p>
      <CommunityEntry entry={entry} group={address} full>
        <p className='entry-links'>
          <Link to={'/v/' + entry.token}>{t('inspect_signatures_and_the_starting_passage')}</Link>
        </p>
      </CommunityEntry>
      {entry.standing === 'waiting' ? <p>{t('discussion_after_approval')}</p> : <Discussion key={entry.post} group={group} entry={entry} />}
    </article>
  );
}
