import { useTranslation } from 'react-i18next';
import { WORLD_MAP_DOTS } from '../data/world-map-dots';
import type { Peer } from '../lib/community/messages';

// One path for the whole map: x is longitude + 180 and y is 90 - latitude.
const land = (() => {
  const { step, lonMin, latMax, cols, rows, bitmap } = WORLD_MAP_DOTS;
  const bits = atob(bitmap);
  const size = step * 0.6;
  let path = '';
  for (let cell = 0; cell < cols * rows; cell++) {
    if (!((bits.charCodeAt(cell >> 3) >> (7 - (cell & 7))) & 1)) continue;
    const x = lonMin + 180 + ((cell % cols) + 0.5) * step - size / 2;
    const y = 90 - latMax + (Math.floor(cell / cols) + 0.5) * step - size / 2;
    path += `M${x.toFixed(1)} ${y.toFixed(1)}h${size}v${size}h${-size}z`;
  }
  return path;
})();

export function PeerMap({ peers }: { peers: Peer[] }) {
  const { t } = useTranslation();
  return (
    <svg className='peer-map' viewBox='0 8 360 140' role='img' aria-label={t('peer_map')}>
      <path d={land} />
      {peers.map(({ id, place }) => place && <circle key={id} cx={place.lon + 180} cy={90 - place.lat} r='3' />)}
    </svg>
  );
}
