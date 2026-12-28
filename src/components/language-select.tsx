import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { languages, languageTag, type Language } from '../lib/languages';
import { changeLanguage } from '../lib/translations';

export function LanguageSelect({ labelled = false }: { labelled?: boolean }) {
  const { t, i18n } = useTranslation();
  const [pending, setPending] = useState<Language>();
  const [failed, setFailed] = useState(false);
  async function select(code: Language) {
    setPending(code);
    setFailed(false);
    try {
      await changeLanguage(code);
    } catch {
      setFailed(true);
    } finally {
      setPending((current) => (current === code ? undefined : current));
    }
  }
  return (
    <span className='language-select'>
      <label>
        {!labelled && (
          <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.9' aria-hidden='true'>
            <circle cx='12' cy='12' r='9.5' />
            <ellipse cx='12' cy='12' rx='4.2' ry='9.5' />
            <path d='M2.5 12h19' />
          </svg>
        )}
        <span className={labelled ? undefined : 'visually-hidden'}>{t('language')}</span>
        <select value={pending ?? i18n.language} title={t('language_hint')} aria-busy={!!pending} onChange={(event) => void select(event.target.value as Language)}>
          {(Object.keys(languages) as Language[]).map((code) => (
            <option key={code} value={code} lang={languageTag(code)}>
              {languages[code]}
            </option>
          ))}
        </select>
      </label>
      {failed && <span role='alert'>{t('language_load_error')}</span>}
    </span>
  );
}
