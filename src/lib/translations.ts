import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import english from '../../public/translations/en/default.json';
import { languageTag, preferredLanguage, type Language } from './languages';

const preference = 'infinipedia.language';

i18next.on('languageChanged', (language) => {
  document.documentElement.lang = languageTag(language);
});

void i18next.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  defaultNS: 'default',
  ns: ['default'],
  resources: { en: { default: english } },
  keySeparator: false,
  interpolation: { escapeValue: false },
  initAsync: false,
});

// The initial language can still be loading when the reader makes a choice.
// Only the most recent request may change the language or save a preference.
let pending: AbortController | undefined;
export function cancelLanguageChange() {
  pending?.abort();
  pending = undefined;
}

export async function changeLanguage(code: Language, remember = true) {
  cancelLanguageChange();
  const controller = new AbortController();
  pending = controller;
  try {
    if (!i18next.hasResourceBundle(code, 'default')) {
      const url = new URL(`translations/${code}/default.json`, document.baseURI);
      const response = await fetch(url, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) });
      if (!response.ok) throw new Error('Language unavailable');
      const catalog = await response.json();
      if (typeof catalog?.language !== 'string') throw new Error('Invalid language resource');
      i18next.addResourceBundle(code, 'default', catalog);
    }
    if (controller.signal.aborted) return false;
    await i18next.changeLanguage(code);
    if (controller.signal.aborted) return false;
    if (remember) {
      try {
        localStorage.setItem(preference, code);
      } catch {
        // A choice still works for this visit when browser storage is blocked.
      }
    }
    return true;
  } catch (error) {
    if (controller.signal.aborted) return false;
    throw error;
  } finally {
    if (pending === controller) pending = undefined;
  }
}

export function initializeLanguage() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(preference);
  } catch {
    // Use browser preferences instead.
  }
  const code = preferredLanguage(saved, navigator.languages);
  if (code !== 'en') void changeLanguage(code, false).catch(() => {});
}

// Workers and storage helpers return the same validation messages even when the
// reader switches language. Translate only known messages at the UI boundary.
const failures = new Map(
  Object.entries(english)
    .filter(([key]) => key.startsWith('failure_'))
    .map(([key, value]) => [value, key]),
);
export function localizeError(message: string) {
  const key = failures.get(message);
  if (key) return i18next.t(key);
  const http = /^Wikipedia answered HTTP (\d{3})$/.exec(message);
  return http ? i18next.t('wiki_http_error', { status: http[1] }) : message;
}
