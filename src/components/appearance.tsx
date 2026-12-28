import i18next from 'i18next';
import { useTranslation } from 'react-i18next';
import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useDismiss } from '../lib/use-dismiss';
import { LanguageSelect } from './language-select';

const options = {
  text: { small: () => i18next.t('small'), standard: () => i18next.t('standard'), large: () => i18next.t('large') },
  width: { standard: () => i18next.t('standard'), wide: () => i18next.t('wide') },
  color: { auto: () => i18next.t('automatic'), light: () => i18next.t('light'), dark: () => i18next.t('dark') },
};
const labels = { text: () => i18next.t('text'), width: () => i18next.t('width'), color: () => i18next.t('color') };
type Setting = keyof typeof options;
type Preferences = { [K in Setting]: keyof (typeof options)[K] };
const defaults: Preferences = { text: 'standard', width: 'standard', color: 'auto' };
const storageKey = 'infinipedia.appearance';

function load(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    return {
      text: typeof saved.text === 'string' && Object.hasOwn(options.text, saved.text) ? saved.text : defaults.text,
      width: saved.width === 'wide' ? 'wide' : defaults.width,
      color: typeof saved.color === 'string' && Object.hasOwn(options.color, saved.color) ? saved.color : defaults.color,
    };
  } catch {
    return defaults;
  }
}

const Appearance = createContext<{ preferences: Preferences; update: (change: Partial<Preferences>) => void } | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState(load);
  const update = (change: Partial<Preferences>) => setPreferences((current) => ({ ...current, ...change }));
  useLayoutEffect(() => {
    const { text, width, color } = preferences;
    Object.assign(document.documentElement.dataset, { text, width, color });
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences));
    } catch {
      // Reading preferences still work when site storage is disabled.
    }
    const theme = document.querySelector('meta[name="theme-color"]');
    const scheme = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => theme?.setAttribute('content', color === 'dark' || (color === 'auto' && scheme.matches) ? '#14181f' : '#ffffff');
    sync();
    scheme.addEventListener('change', sync);
    return () => scheme.removeEventListener('change', sync);
  }, [preferences]);
  return <Appearance.Provider value={{ preferences, update }}>{children}</Appearance.Provider>;
}

// Rendered twice when the settings page is open, so each copy names its own radio buttons.
export function AppearanceFields() {
  const { preferences, update } = useContext(Appearance)!;
  const id = useId();
  return (
    <div className='appearance-fields'>
      {(Object.keys(options) as Setting[]).map((setting) => (
        <fieldset key={setting}>
          <legend>{labels[setting]()}</legend>
          {Object.entries(options[setting]).map(([value, label]) => (
            <label key={value}>
              <input type='radio' name={id + setting} value={value} checked={preferences[setting] === value} onChange={() => update({ [setting]: value })} />
              <span>{label()}</span>
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  );
}

export function SettingsButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useDismiss(box, open, () => setOpen(false));
  return (
    <div
      className='appearance'
      ref={box}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        className='appearance-button'
        type='button'
        ref={button}
        aria-expanded={open}
        aria-controls='appearance-menu'
        aria-label={t('settings')}
        title={t('settings')}
        onClick={() => setOpen(!open)}
      >
        <svg width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinejoin='round' aria-hidden='true'>
          <path d='M10.2 5.2L10.4 2.5L13.6 2.5L13.8 5.2L15.5 5.9L17.6 4.2L19.8 6.4L18.1 8.5L18.8 10.2L21.5 10.4L21.5 13.6L18.8 13.8L18.1 15.5L19.8 17.6L17.6 19.8L15.5 18.1L13.8 18.8L13.6 21.5L10.4 21.5L10.2 18.8L8.5 18.1L6.4 19.8L4.2 17.6L5.9 15.5L5.2 13.8L2.5 13.6L2.5 10.4L5.2 10.2L5.9 8.5L4.2 6.4L6.4 4.2L8.5 5.9z' />
          <circle cx='12' cy='12' r='3' />
        </svg>
      </button>
      <div className='appearance-menu' id='appearance-menu' hidden={!open}>
        <AppearanceFields />
        <LanguageSelect />
        <Link to='/settings' onClick={() => setOpen(false)}>
          {t('all_settings')}
        </Link>
      </div>
    </div>
  );
}
