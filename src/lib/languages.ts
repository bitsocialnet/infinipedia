// Show each language in its own script, even when the current UI is unfamiliar.
export const languages = {
  de: 'Deutsch',
  en: 'English',
  es: 'Español',
  fr: 'Français',
  it: 'Italiano',
  nl: 'Nederlands',
  pt: 'Português (Brasil)',
  ja: '日本語',
  ko: '한국어',
  zh: '简体中文',
} as const;

export type Language = keyof typeof languages;

export function preferredLanguage(saved: string | null, browser: readonly string[]): Language {
  if (saved && Object.hasOwn(languages, saved)) return saved as Language;
  for (const locale of browser) {
    const code = locale.split('-')[0].toLowerCase();
    if (code === 'zh' && /-(Hant|HK|MO|TW)\b/i.test(locale)) continue;
    if (Object.hasOwn(languages, code)) return code as Language;
  }
  return 'en';
}

export function languageTag(code: string) {
  if (code === 'pt') return 'pt-BR';
  if (code === 'zh') return 'zh-Hans';
  return code;
}
