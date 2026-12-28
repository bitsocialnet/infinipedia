import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isCommunityId } from '../data/groups';
import { askGroup } from '../lib/community/client';
import type { Network } from '../lib/community/messages';
import { useProviders } from '../lib/community/providers';
import { useFollows } from '../lib/follows';
import { openSourceAi } from '../site';
import { PeerMap } from './peer-map';

// Opening a community is what makes the browser look for peers, so this opens one and then watches.
function useNetwork() {
  const providers = useProviders();
  const followed = useFollows().find(isCommunityId)?.slice('community-'.length);
  const address = followed ?? openSourceAi.address;
  const [state, setState] = useState<{ network?: Network; settled: boolean }>({ settled: false });
  useEffect(() => {
    let timer = 0;
    let stopped = false;
    let settled = false;
    void askGroup({ type: 'group', address }).then(() => {
      settled = true;
    });
    async function look() {
      const { network } = await askGroup({ type: 'network' });
      if (stopped) return;
      setState({ network, settled });
      timer = window.setTimeout(() => void look(), 1500);
    }
    void look();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [address, providers]);
  return state;
}

export function Peers() {
  const { t, i18n } = useTranslation();
  const { network, settled } = useNetwork();
  const peers = network?.peers ?? [];
  if (network?.via === 'services' && !peers.length) return <p>{t('connected_through_services')}</p>;
  if (!peers.length) return <p role='status'>{t(settled ? 'no_connections' : 'connecting')}</p>;
  const time = new Intl.DateTimeFormat(i18n.language, { timeStyle: 'short' });
  return (
    <>
      <p role='status'>{t('connections_count', { count: peers.length })}</p>
      <PeerMap peers={peers} />
      <ul className='rows peers'>
        {peers.map(({ id, transport, since, place }) => (
          <li key={id}>
            <span>{place?.name || t('unknown_place')}</span>
            <small>{t('connected_since', { transport, time: time.format(since) })}</small>
            <code title={id}>{id.slice(0, 8) + '…' + id.slice(-6)}</code>
          </li>
        ))}
      </ul>
      <p className='fine-print'>{t('peer_map_note')}</p>
    </>
  );
}
