import i18next from 'i18next';
import { useTranslation } from 'react-i18next';
import { ToolDialog } from './tool-dialog';
import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';

const options = {
  text: { small: () => i18next.t('small'), standard: () => i18next.t('standard'), large: () => i18next.t('large') },
  width: { standard: () => i18next.t('standard'), wide: () => i18next.t('wide') },
  color: { auto: () => i18next.t('automatic'), light: () => i18next.t('light'), dark: () => i18next.t('dark') },
};
const labels = { text: () => i18next.t('text'), width: () => i18next.t('width'), color: () => i18next.t('color') };
type Setting = keyof typeof options;
type Preferences = { [K in Setting]: keyof (typeof options)[K] } & { hidden: boolean };
const defaults: Preferences = { text: 'standard', width: 'standard', color: 'auto', hidden: false };
const storageKey = 'infinipedia.appearance';

function load(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    return {
      text: typeof saved.text === 'string' && Object.hasOwn(options.text, saved.text) ? saved.text : defaults.text,
      width: saved.width === 'wide' ? 'wide' : defaults.width,
      color: typeof saved.color === 'string' && Object.hasOwn(options.color, saved.color) ? saved.color : defaults.color,
      hidden: saved.hidden === true,
    };
  } catch {
    return defaults;
  }
}

const Appearance = createContext<{ preferences: Preferences; update: (change: Partial<Preferences>) => void; open: () => void } | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [preferences, setPreferences] = useState(load);
  const [open, setOpen] = useState(false);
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
    const sync = () => theme?.setAttribute('content', color === 'dark' || (color === 'auto' && scheme.matches) ? '#161b24' : '#fbf6ea');
    sync();
    scheme.addEventListener('change', sync);
    return () => scheme.removeEventListener('change', sync);
  }, [preferences]);
  return (
    <Appearance.Provider value={{ preferences, update, open: () => setOpen(true) }}>
      {children}
      {open && (
        <ToolDialog title={t('appearance')} done={t('done')} close={() => setOpen(false)}>
          <Controls name='dialog' />
        </ToolDialog>
      )}
    </Appearance.Provider>
  );
}

function Controls({ name }: { name: string }) {
  useTranslation();
  const { preferences, update } = useContext(Appearance)!;
  return (
    <div className='appearance-settings'>
      {(Object.keys(options) as Setting[]).map((setting) => (
        <fieldset key={setting}>
          <legend>{labels[setting]()}</legend>
          {Object.entries(options[setting]).map(([value, label]) => (
            <label key={value}>
              <input type='radio' name={name + '-' + setting} value={value} checked={preferences[setting] === value} onChange={() => update({ [setting]: value })} />
              {label()}
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  );
}

export function AppearanceButton() {
  const { t } = useTranslation();
  const { open } = useContext(Appearance)!;
  return (
    <button className='appearance-button' aria-haspopup='dialog' type='button' aria-label={t('appearance')} title={t('appearance')} onClick={open}>
      Aa
    </button>
  );
}

export function AppearanceRail() {
  const { t } = useTranslation();
  const { preferences, update } = useContext(Appearance)!;
  const { hidden } = preferences;
  return (
    <aside className={'appearance-rail' + (hidden ? ' collapsed' : '')} aria-label={t('appearance')}>
      <div className='rail-title'>
        {!hidden && <h2>{t('appearance')}</h2>}
        <button
          type='button'
          aria-expanded={!hidden}
          aria-label={hidden ? t('show_appearance') : t('hide_appearance')}
          title={hidden ? t('show_appearance') : undefined}
          onClick={() => update({ hidden: !hidden })}
        >
          {hidden ? 'Aa' : t('hide')}
        </button>
      </div>
      {!hidden && <Controls name='rail' />}
    </aside>
  );
}
