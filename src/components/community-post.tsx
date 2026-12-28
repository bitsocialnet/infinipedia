import { lazy, Suspense, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAccount } from '../lib/accounts/client';
import { askGroup } from '../lib/community/client';
import type { Answer, Ask, Problem, Question } from '../lib/community/messages';

const AccountDialog = lazy(() => import('./account-dialog'));

export function useProblem() {
  const { t } = useTranslation();
  return (problem: Problem, detail = '') => {
    if (problem === 'refused') return detail ? t('group_refused_because', { reason: detail }) : t('group_refused');
    if (problem === 'unsupported') return t('group_check_unsupported');
    if (problem === 'unconfirmed') return t('group_unconfirmed');
    if (problem === 'account') return t('account_account_changed');
    return t('group_unreachable');
  };
}

// Sends one signed post, reply or decision. The group may ask the writer a question first.
export function useGroupPost() {
  const { account } = useAccount();
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState<{ ask: Question; reply: (value: string) => void }>();
  const [result, setResult] = useState<Answer>();
  const active = useRef(false);
  async function send(ask: Ask) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setResult(undefined);
    const answer = await askGroup(ask, { onQuestion: (value, reply) => setQuestion({ ask: value, reply }) });
    active.current = false;
    setQuestion(undefined);
    setBusy(false);
    setResult(answer);
    return answer;
  }
  return { account, busy, question, result, send, answered: () => setQuestion(undefined) };
}

export function GroupQuestion({ question, answered }: { question: { ask: Question; reply: (value: string) => void }; answered: () => void }) {
  const { t } = useTranslation();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    question.reply(String(new FormData(event.currentTarget).get('answer') ?? '').trim());
    answered();
  }
  return (
    <form className='group-question' onSubmit={submit}>
      <p>{t('group_asks')}</p>
      {question.ask.kind === 'image' ? <img src={question.ask.value} alt={t('group_check_image')} /> : <p className='group-question-text'>{question.ask.value}</p>}
      <label>
        {t('your_answer')}
        <input name='answer' required autoComplete='off' autoCapitalize='off' autoFocus />
      </label>
      <button type='submit' className='fork-primary'>
        {t('send_answer')}
      </button>
    </form>
  );
}

// Group posts carry a public address, so they need a key the network can check. Reading never does. The dialog stays
// open once the account exists, because that is when it shows the recovery key.
export function AccountGate({ reason, children }: { reason: string; children: ReactNode }) {
  const { t } = useTranslation();
  const { account } = useAccount();
  const [open, setOpen] = useState(false);
  return (
    <>
      {account ? (
        children
      ) : (
        <div className='key-needed'>
          <p>{reason}</p>
          <button type='button' className='fork-primary' aria-haspopup='dialog' onClick={() => setOpen(true)}>
            {t('create_account')}
          </button>
        </div>
      )}
      {open && (
        <Suspense fallback={null}>
          <AccountDialog initial='signup' close={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}

export function PostStatus({ busy, result, waiting, live }: { busy: boolean; result?: Answer; waiting: string; live: string }) {
  const { t } = useTranslation();
  const explain = useProblem();
  if (busy) return <p role='status'>{t('sending_to_group')}</p>;
  if (result?.problem) return <p role='alert'>{explain(result.problem, result.detail)}</p>;
  if (result?.receipt) return <p role='status'>{result.receipt.status === 'waiting' ? waiting : live}</p>;
  return null;
}
