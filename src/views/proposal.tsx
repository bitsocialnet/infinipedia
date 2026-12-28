import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CommunityEntry, PostText, useWhen, Writer } from '../components/community-entry';
import { AccountGate, GroupQuestion, PostStatus, useGroupPost, useProblem } from '../components/community-post';
import { pathForTitle } from '../lib/article';
import { askGroup } from '../lib/community/client';
import type { GroupRecord, Problem, Reply, Topic } from '../lib/community/messages';
import { checkGroup, removeTopic, useCommunities, useCommunityStatus } from '../lib/community/store';
import { GroupStatus } from './community';

function ReplyForm({ group, post, parent, done }: { group: string; post: string; parent: string; done: () => void }) {
  const { t } = useTranslation();
  const { account, busy, question, result, send, answered } = useGroupPost();
  const [text, setText] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = await send({ type: 'reply', address: group, post, parent, content: text.trim(), account: account!.revision });
    if (!answer?.receipt) return;
    setText('');
    window.setTimeout(done, 30_000);
  }
  return (
    <AccountGate reason={t('reply_needs_a_key')}>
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
    </AccountGate>
  );
}

// Writers can take back their own posts, and a community's editors can remove anyone's.
function RemovePost({ group, post, writer, done }: { group: GroupRecord; post: string; writer: string; done: () => void }) {
  const { t } = useTranslation();
  const { account, busy, question, result, send, answered } = useGroupPost();
  const own = account?.address === writer;
  if (!account || (!own && !(account.address in group.editors))) return null;
  async function remove() {
    if (!window.confirm(t('remove_post_confirm'))) return;
    const answer = await send({ type: 'remove', address: group.address, post, own, account: account!.revision });
    if (answer?.receipt) done();
  }
  return (
    <>
      <button type='button' className='text-button' disabled={busy} onClick={() => void remove()}>
        {t('remove')}
      </button>
      {question ? <GroupQuestion question={question} answered={answered} /> : <PostStatus busy={busy} result={result} waiting='' live='' />}
    </>
  );
}

function Replies({ group, post }: { group: GroupRecord; post: string }) {
  const { t } = useTranslation();
  const explain = useProblem();
  const when = useWhen();
  const [replies, setReplies] = useState<Reply[]>();
  const [problem, setProblem] = useState<Problem>();
  const [target, setTarget] = useState(post);
  const [removed, setRemoved] = useState<string[]>([]);
  const { address } = group;
  const [round, setRound] = useState(0);
  const load = () => setRound((value) => value + 1);
  useEffect(() => {
    const leaving = new AbortController();
    void askGroup({ type: 'thread', address, post }, { signal: leaving.signal }).then((answer) => {
      if (leaving.signal.aborted) return;
      setProblem(answer.problem);
      if (answer.replies) setReplies(answer.replies);
    });
    return () => leaving.abort();
  }, [address, post, round]);
  return (
    <section className='discussion'>
      <h2>{t('replies')}</h2>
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
            {reply.removed || removed.includes(reply.cid) ? (
              <p className='reply-text'>{t('reply_removed')}</p>
            ) : (
              <>
                <PostText>{reply.content}</PostText>
                {target === reply.cid ? (
                  <ReplyForm group={address} post={post} parent={reply.cid} done={load} />
                ) : (
                  <div className='post-actions'>
                    <button type='button' className='text-button' onClick={() => setTarget(reply.cid)}>
                      {t('reply')}
                    </button>
                    <RemovePost group={group} post={reply.cid} writer={reply.writer} done={() => setRemoved((posts) => [...posts, reply.cid])} />
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ol>
      {target === post ? (
        <ReplyForm group={address} post={post} parent={post} done={load} />
      ) : (
        <button type='button' className='text-button' onClick={() => setTarget(post)}>
          {t('reply')}
        </button>
      )}
    </section>
  );
}

function TopicPage({ group, topic }: { group: GroupRecord; topic: Topic }) {
  const { t } = useTranslation();
  const when = useWhen();
  const navigate = useNavigate();
  const article = '/wiki/' + pathForTitle(topic.article);
  return (
    <article className='page community community-post'>
      <title>{`${topic.title} – Infinipedia`}</title>
      <nav className='breadcrumb'>
        <Link to={article}>{topic.article}</Link> / <Link to={article + '/discussion'}>{t('discussion')}</Link>
      </nav>
      <h1 dir='auto'>{topic.title}</h1>
      <p className='entry-meta'>
        <Writer address={topic.writer} name={topic.writerName} /> · {when(topic.at)} · <Link to={'/group/' + group.address}>{group.title}</Link>
      </p>
      <PostText>{topic.text}</PostText>
      <RemovePost
        group={group}
        post={topic.post}
        writer={topic.writer}
        done={() => {
          removeTopic(group.address, topic.post);
          void navigate(article + '/discussion', { replace: true });
        }}
      />
      {topic.standing === 'waiting' ? <p>{t('discussion_after_approval')}</p> : <Replies key={topic.post} group={group} post={topic.post} />}
    </article>
  );
}

export function ProposalPage() {
  const { t } = useTranslation();
  const { address = '', post = '' } = useParams();
  const group = useCommunities().saved.find((saved) => saved.group.address === address)?.group;
  const status = useCommunityStatus(address);
  const entry = group?.entries.find((item) => item.post === post);
  const topic = group?.topics.find((item) => item.post === post);
  const missing = !entry && !topic;
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (missing) void checkGroup(address, true).then(() => setAsked(true));
  }, [address, missing]);
  if (group && topic) return <TopicPage group={group} topic={topic} />;
  // The community answered, and the post is not in its list.
  const gone = asked && !!group && !status;
  if (!group || !entry)
    return (
      <section className='status'>
        <h1>{gone ? t('post_not_here') : status === 'checking' || !status ? t('asking_the_group') : t('group_not_found')}</h1>
        <GroupStatus address={address} />
        <Link to={'/group/' + address}>{t('back_to_the_group')}</Link>
      </section>
    );
  return (
    <article className='page community community-post'>
      <nav className='breadcrumb'>
        <Link to='/groups'>{t('points_of_view')}</Link> / <Link to={'/group/' + address}>{group.title}</Link>
      </nav>
      <p className={'standing standing-' + entry.standing}>
        {entry.standing === 'published' ? t('standing_published') : entry.standing === 'waiting' ? t('standing_waiting') : t('standing_open')}
      </p>
      <CommunityEntry entry={entry} group={address} full>
        <p className='entry-links'>
          <Link to={'/v/' + entry.token}>{t('open_this_edit')}</Link>
        </p>
      </CommunityEntry>
      {entry.standing === 'waiting' ? <p>{t('discussion_after_approval')}</p> : <Replies key={entry.post} group={group} post={entry.post} />}
    </article>
  );
}
