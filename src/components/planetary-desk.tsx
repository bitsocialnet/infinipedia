import { Link } from 'react-router-dom';
import { groups } from '../data/groups';
import { planetaryTitles } from '../data/planetary-baselines';
import identity from '../data/planetary-identity.json';
import { pathForTitle } from '../lib/article';
import { refreshEdition, useEdition } from '../lib/edition-store';
import { toggleFollow, useFollows } from '../lib/follows';

export function EditionStatus() {
  const { edition, status, retryAt } = useEdition();
  const latest = edition?.entries.at(-1);
  return (
    <div className='edition-status'>
      <p aria-live='polite'>
        {status === 'loading' && 'Verifying the included edition…'}
        {status === 'checking' && 'Checking for a newer signed edition…'}
        {status === 'current' && 'Up to date with the publisher.'}
        {status === 'included' && 'Showing the verified edition included with Infinipedia.'}
        {status === 'saved' && 'Showing the last verified edition saved in this browser.'}
        {retryAt > 0 ? (
          <>
            Gateway rate limit. Check again after {new Date(retryAt).toLocaleTimeString()}.{' '}
            {edition ? 'Showing the last verified edition.' : 'No verified edition is available.'}
          </>
        ) : (
          status === 'unavailable' && (edition ? 'Publisher unavailable or update unverified. Showing the last verified edition.' : 'No verified edition is available.')
        )}
        {latest && <> Latest edit: {latest.summary}</>}
      </p>
      <button type='button' className='text-button' onClick={() => void refreshEdition(true)} disabled={status === 'checking' || status === 'loading' || retryAt > 0}>
        Check for updates
      </button>
      <details>
        <summary>Publisher identity</summary>
        <p>Ed25519 public key</p>
        <code>{identity.publicKey}</code>
        <p>IPNS address</p>
        <code>{identity.ipns}</code>
        <p>The group signs the index covering every revision. Its first three leads were prepared with AI assistance.</p>
      </details>
    </div>
  );
}

export function DeskFeature() {
  const followed = useFollows().includes('planetary');
  return (
    <section className='home-section desk-feature' aria-labelledby='desk-heading'>
      <h2 id='desk-heading'>Planetary Desk</h2>
      <p>{groups.planetary.description}</p>
      <ul aria-label='Planetary Desk articles'>
        {planetaryTitles.map((title) => (
          <li key={title}>
            <Link to={`/wiki/${pathForTitle(title)}?v=planetary`}>{title.replace(' (dwarf planet)', '')}</Link>
          </li>
        ))}
      </ul>
      {followed ? (
        <Link to='/groups'>Manage your Planetary Desk subscription</Link>
      ) : (
        <button type='button' className='desk-follow' onClick={() => toggleFollow('planetary')}>
          Follow Planetary Desk
        </button>
      )}
    </section>
  );
}
