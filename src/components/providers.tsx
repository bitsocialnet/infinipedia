import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { addressPattern } from '../lib/community/messages';
import { defaultProviders, parseProviders, saveProviders, useProviders } from '../lib/community/providers';

// Accepts the address itself or a link that contains it.
const findAddress = (value: string) => value.split(/[^1-9A-HJ-NP-Za-km-z]+/).find((part) => addressPattern.test(part));

export function OpenGroup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [error, setError] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = findAddress(String(new FormData(event.currentTarget).get('address') ?? ''));
    setError(!address);
    if (address) void navigate('/group/' + address);
  }
  return (
    <form className='open-group' onSubmit={submit}>
      <label htmlFor='group-address'>{t('group_address')}</label>
      <div className='search-field'>
        <input id='group-address' name='address' required spellCheck={false} autoCapitalize='off' autoComplete='off' placeholder='12D3KooW…' />
        <button type='submit'>{t('open')}</button>
      </div>
      {error && <p role='alert'>{t('group_address_hint')}</p>}
    </form>
  );
}

export function ProviderSettings() {
  const { t } = useTranslation();
  const current = useProviders();
  const [message, setMessage] = useState<'saved' | 'invalid'>();
  const custom = current !== defaultProviders;
  const lines = (form: FormData, name: string) =>
    String(form.get(name) ?? '')
      .split(/\s+/)
      .filter(Boolean);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = parseProviders({ gateways: lines(form, 'gateways'), pubsub: lines(form, 'pubsub') });
    setMessage(next ? 'saved' : 'invalid');
    if (next) saveProviders(next);
  }
  return (
    <details className='provider-settings'>
      <summary>{t('network_providers')}</summary>
      <p>{t('network_providers_explanation')}</p>
      <form key={JSON.stringify(current)} onSubmit={submit}>
        <label>
          {t('ipfs_gateways')}
          <textarea name='gateways' rows={3} spellCheck={false} defaultValue={current.gateways.join('\n')} />
        </label>
        <label>
          {t('pubsub_providers')}
          <textarea name='pubsub' rows={2} spellCheck={false} defaultValue={current.pubsub.join('\n')} />
        </label>
        <button type='submit' className='fork-primary'>
          {t('save_providers')}
        </button>
        {custom && (
          <button
            type='button'
            className='text-button'
            onClick={() => {
              saveProviders();
              setMessage(undefined);
            }}
          >
            {t('use_the_default_providers')}
          </button>
        )}
      </form>
      {message && <p role={message === 'saved' ? 'status' : 'alert'}>{message === 'saved' ? t('providers_saved') : t('providers_invalid')}</p>}
    </details>
  );
}
