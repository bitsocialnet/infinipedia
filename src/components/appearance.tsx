import i18next from 'i18next';
import { useTranslation } from 'react-i18next';
import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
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

export function AppearanceButton() {
  const { t } = useTranslation();
  const { preferences, update } = useContext(Appearance)!;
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
        aria-label={t('appearance')}
        title={t('appearance')}
        onClick={() => setOpen(!open)}
      >
        Aa
      </button>
      <div className='appearance-menu' id='appearance-menu' hidden={!open}>
        {(Object.keys(options) as Setting[]).map((setting) => (
          <fieldset key={setting}>
            <legend>{labels[setting]()}</legend>
            {Object.entries(options[setting]).map(([value, label]) => (
              <label key={value}>
                <input type='radio' name={setting} value={value} checked={preferences[setting] === value} onChange={() => update({ [setting]: value })} />
                <span>{label()}</span>
              </label>
            ))}
          </fieldset>
        ))}
        <LanguageSelect />
      </div>
    </div>
  );
}
