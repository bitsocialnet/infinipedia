import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { openSourceAi } from '../site';
import { addressPattern } from '../lib/community/messages';
import { communityId } from '../lib/community/store';
import { defaultProviders, parseProviders, routes, saveProviders, useProviders, type Route } from '../lib/community/providers';
import { useFollows } from '../lib/follows';

// Accepts the address itself or a link that contains it.
const findAddress = (value: string) => value.split(/[^1-9A-HJ-NP-Za-km-z]+/).find((part) => addressPattern.test(part));

export function OpenGroup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [error, setError] = useState(false);
  const added = useFollows().includes(communityId(openSourceAi.address));
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = findAddress(String(new FormData(event.currentTarget).get('address') ?? ''));
    setError(!address);
    if (address) void navigate('/group/' + address);
  }
  return (
    <form className='open-group' onSubmit={submit}>
      {!added && (
        <p>
          <Link to={'/group/' + openSourceAi.address}>{openSourceAi.name}</Link>
          <small>{t('open_source_ai_description')}</small>
        </p>
      )}
      <label htmlFor='group-address'>{t('group_address')}</label>
      <div className='search-field'>
        <input id='group-address' name='address' required spellCheck={false} autoCapitalize='off' autoComplete='off' placeholder='12D3KooW…' />
        <button type='submit'>{t('open')}</button>
      </div>
      {error && <p role='alert'>{t('group_address_hint')}</p>}
    </form>
  );
}

export function ConnectionSettings() {
  const { t } = useTranslation();
  const current = useProviders();
  const [message, setMessage] = useState<'saved' | 'invalid'>();
  const lines = (form: FormData, name: string) =>
    String(form.get(name) ?? '')
      .split(/\s+/)
      .filter(Boolean);
  const names: Record<Route, string> = { both: t('route_both'), peers: t('route_peers'), services: t('route_services') };
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = parseProviders({ route: current.route, routers: lines(form, 'routers'), gateways: lines(form, 'gateways'), pubsub: lines(form, 'pubsub') });
    setMessage(next ? 'saved' : 'invalid');
    if (next) saveProviders(next);
  }
  return (
    <>
      <fieldset className='choices'>
        <legend>{t('how_communities_reach_you')}</legend>
        {routes.map((route) => (
          <label key={route}>
            <input type='radio' name='route' checked={current.route === route} onChange={() => saveProviders({ ...current, route })} />
            <span>{names[route]}</span>
          </label>
        ))}
      </fieldset>
      <details className='provider-settings'>
        <summary>{t('service_addresses')}</summary>
        <p>{t('service_addresses_explanation')}</p>
        <form key={JSON.stringify(current)} onSubmit={submit}>
          <label>
            {t('peer_finders')}
            <textarea name='routers' rows={4} spellCheck={false} defaultValue={current.routers.join('\n')} />
          </label>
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
          {current !== defaultProviders && (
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
    </>
  );
}
