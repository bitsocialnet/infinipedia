import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { pathForTitle } from '../lib/article';
import { addTopic, checkGroup, useCommunities, useCommunityStatus, useDiscussionPlaces, useDiscussions, type Discussed } from '../lib/community/store';
import { wikiPage } from '../lib/wiki-history';
import { generalDiscussion } from '../site';
import { useWhen, Writer } from './community-entry';
import { AccountGate, GroupQuestion, PostStatus, useGroupPost, useProblem } from './community-post';
import { Loading } from './skeleton';

const general = generalDiscussion.address;

// `everywhere` lists several articles together, so each item names its own.
export function DiscussionList({ items, everywhere }: { items: Discussed[]; everywhere?: boolean }) {
  const { t } = useTranslation();
  const when = useWhen();
  return (
    <ul className='community-entries'>
      {items.map(({ group, topic, entry }) => {
        const { post, writer, writerName, at, replies } = (topic ?? entry)!;
        return (
          <li key={post}>
            <h3 dir='auto'>
              <Link to={`/group/${group.address}/${post}`}>{topic ? topic.title : entry.reason}</Link>
            </h3>
            <p className='entry-meta'>
              {everywhere && topic && (
                <>
                  <Link to={`/wiki/${pathForTitle(topic.article)}/discussion`}>{topic.article}</Link> ·{' '}
                </>
              )}
              {entry && <>{t('suggested_edit')} · </>}
              <Writer address={writer} name={writerName} /> · {when(at)} · {t('replies_count', { count: replies })}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function NewDiscussion({ article, close }: { article: string; close: (message?: string) => void }) {
  const { t } = useTranslation();
  const { account, busy, question, result, send, answered } = useGroupPost();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  if (!account) return;
  const { address, name, revision } = account;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const topic = { article, title: title.trim(), text: text.trim() };
    const answer = await send({ type: 'propose', address: general, article, title: topic.title, content: topic.text, account: revision });
    const { status, cid } = answer?.receipt ?? {};
    if (!status) return;
    if (status === 'live' && cid)
      addTopic(general, { ...topic, post: cid, writer: address, writerName: name || undefined, at: Math.floor(Date.now() / 1000), standing: 'open', replies: 0 });
    close(t(status === 'live' ? 'topic_sent' : 'topic_waiting'));
  }
  return (
    <div className='new-discussion'>
      <form className='reply-form' onSubmit={(event) => void submit(event)}>
        <label>
          {t('topic_title')}
          <input required maxLength={200} value={title} readOnly={busy} autoFocus onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label>
          {t('topic_text')}
          <textarea required rows={5} maxLength={8000} value={text} readOnly={busy} onChange={(event) => setText(event.target.value)} />
        </label>
        <p className='entry-meta'>{t('topic_is_public')}</p>
        <div className='sign-actions'>
          <button type='submit' className='fork-primary' disabled={busy || !title.trim() || !text.trim()}>
            {t('post')}
          </button>
          <button type='button' className='text-button' disabled={busy} onClick={() => close()}>
            {t('cancel')}
          </button>
        </div>
      </form>
      {question && <GroupQuestion question={question} answered={answered} />}
      {!question && <PostStatus busy={busy} result={result} waiting='' live='' />}
    </div>
  );
}

// Wikipedia's Talk page, made of posts from the communities a reader chose and the general one.
export function DiscussionView({ title }: { title: string }) {
  const { t } = useTranslation();
  const explain = useProblem();
  const items = useDiscussions(title);
  const places = useDiscussionPlaces();
  const opened = useCommunities().saved.some(({ group }) => group.address === general);
  const status = useCommunityStatus(general);
  const [writing, setWriting] = useState(false);
  const [message, setMessage] = useState<string>();
  const check = () => places.forEach((address) => void checkGroup(address, true));
  useEffect(() => {
    for (const address of places) void checkGroup(address, true);
  }, [places]);
  const problem = status !== 'checking' && status;
  return (
    <section className='discussions'>
      <h2 className='visually-hidden'>{t('discussion')}</h2>
      {!items.length && opened && !writing && <p>{t('no_discussions_yet')}</p>}
      {writing ? (
        <AccountGate reason={t('topic_needs_an_account')}>
          <NewDiscussion
            article={title}
            close={(next) => {
              setWriting(false);
              setMessage(next);
            }}
          />
        </AccountGate>
      ) : (
        <button
          type='button'
          className='fork-primary'
          onClick={() => {
            setWriting(true);
            setMessage(undefined);
          }}
        >
          {t('start_a_discussion')}
        </button>
      )}
      {message && <p role='status'>{message}</p>}
      {problem && (
        <p role='alert'>
          {explain(problem)}{' '}
          <button type='button' className='text-button' onClick={check}>
            {t('try_again')}
          </button>
        </p>
      )}
      {!items.length && !opened && !problem && <Loading name='list' label={t('loading_discussions')} />}
      <DiscussionList items={items} />
      <p className='more-links'>
        <Link to={'/group/' + general}>{t('recent_discussions')}</Link>
        <a href={wikiPage('Talk:' + title)}>{t('discussion_on_wikipedia')}</a>
      </p>
    </section>
  );
}
