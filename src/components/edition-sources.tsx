import { useTranslation } from 'react-i18next';
import type { EditionSource } from '../lib/edition';

export function EditionSources({ sources }: { sources: EditionSource[] }) {
  const { t } = useTranslation();
  return (
    <div className='edition-sources'>
      <strong>{t('sources_for_this_lead')}</strong>
      <ul>
        {sources.map((source, index) => (
          <li key={index}>
            <a href={source.url} rel='noreferrer'>
              {source.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
