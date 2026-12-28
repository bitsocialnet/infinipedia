import { Suspense, use, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { Entry } from '../lib/community/messages';
import { readPassage, type Passage } from '../lib/passage';
import { AiNote } from './ai-note';
import { shortAddress } from './signing-identity';
import { DiffBlock } from './text';

const passages = new Map<string, Promise<Passage>>();
function passageOf(token: string) {
  const known = passages.get(token) ?? readPassage(token);
  passages.set(token, known);
  return known;
}

export function Writer({ address, name }: { address: string; name?: string }) {
  // A display name is whatever the writer typed. The address is what identifies them.
  return (
    <bdi title={address}>
      {name && <strong>{name}</strong>} <code>{shortAddress(address)}</code>
    </bdi>
  );
}

export function useWhen() {
  const { i18n } = useTranslation();
  return (seconds: number) => new Date(seconds * 1000).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' });
}

// Posts are plain text. Only a full web address becomes a link.
const address = /(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]}'])/;
export function PostText({ children }: { children: string }) {
  return (
    <p className='reply-text' dir='auto'>
      {children.split(address).map((part, index) =>
        index % 2 ? (
          <a key={index} href={part} rel='ugc nofollow noreferrer'>
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  );
}

function Body({ entry, group, children, full }: { entry: Entry; group: string; children?: ReactNode; full?: boolean }) {
  const { t } = useTranslation();
  const when = useWhen();
  const { original, edits } = use(passageOf(entry.token));
  const edit = edits.at(-1)!;
  const before = edits.at(-2)?.wording ?? original.quote;
  const change = (
    <div className='history-changes'>
      <DiffBlock before={{ kind: 'paragraph', text: before }} after={{ kind: 'paragraph', text: edit.wording }} />
    </div>
  );
  return (
    <>
      {!full && (
        <h3>
          <Link to={`/group/${group}/${entry.post}`}>{original.title}</Link>
        </h3>
      )}
      <p className='entry-reason'>{edit.reason}</p>
      <p className='entry-meta'>
        <Writer address={entry.writer} name={entry.writerName} /> · {when(entry.at)} ·{' '}
        <a href={edit.source} rel='ugc noreferrer'>
          {t('source_at', { host: new URL(edit.source).hostname })}
        </a>
        {!full && entry.standing !== 'waiting' && (
          <>
            {' '}
            · <Link to={`/group/${group}/${entry.post}`}>{t('replies_count', { count: entry.replies })}</Link>
          </>
        )}
      </p>
      <AiNote ai={edit.ai} />
      {full ? (
        change
      ) : (
        <details className='entry-change' open={entry.standing === 'waiting'}>
          <summary>{t('show_the_change')}</summary>
          {change}
        </details>
      )}
      {children}
    </>
  );
}

export function CommunityEntry(props: { entry: Entry; group: string; children?: ReactNode; full?: boolean }) {
  return (
    <Suspense fallback={<p className='entry-meta'>…</p>}>
      <Body {...props} />
    </Suspense>
  );
}
