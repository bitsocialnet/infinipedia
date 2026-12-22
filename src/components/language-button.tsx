import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { languages, languageTag, type Language } from '../lib/languages';
import { cancelLanguageChange, changeLanguage } from '../lib/translations';
import { ToolDialog } from './tool-dialog';

export function LanguageButton() {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<'pending' | 'error'>();

  function close() {
    if (status === 'pending') cancelLanguageChange();
    setOpen(false);
    setStatus(undefined);
  }

  async function select(code: Language) {
    setStatus('pending');
    try {
      if (await changeLanguage(code)) {
        setStatus(undefined);
        setOpen(false);
      }
    } catch {
      setStatus('error');
    }
  }

  return (
    <>
      <button className='language-button' type='button' aria-label={t('language')} title={t('interface_language')} aria-haspopup='dialog' onClick={() => setOpen(true)}>
        <svg width='19' height='19' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.7' aria-hidden='true'>
          <circle cx='12' cy='12' r='9.5' />
          <ellipse cx='12' cy='12' rx='4.2' ry='9.5' />
          <path d='M2.5 12h19' />
        </svg>
        <span aria-hidden='true'>{i18n.language.toUpperCase()}</span>
      </button>
      {open && (
        <ToolDialog title={t('interface_language')} done={t('close')} close={close} className='language-dialog'>
          <p>{t('language_hint')}</p>
          <div className='language-list'>
            {(Object.keys(languages) as Language[]).map((code) => (
              <button key={code} type='button' lang={languageTag(code)} aria-pressed={code === i18n.language} onClick={() => void select(code)}>
                {languages[code]}
                {code === i18n.language && (
                  <svg width='16' height='16' viewBox='0 0 16 16' fill='none' stroke='currentColor' strokeWidth='2' aria-hidden='true'>
                    <path d='M2 8l4 4 8-9' />
                  </svg>
                )}
              </button>
            ))}
          </div>
          {status === 'pending' && <p role='status'>{t('language_loading')}</p>}
          {status === 'error' && <p role='alert'>{t('language_load_error')}</p>}
        </ToolDialog>
      )}
    </>
  );
}
