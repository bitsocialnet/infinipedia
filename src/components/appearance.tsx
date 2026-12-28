import i18next from 'i18next';
import { useTranslation } from 'react-i18next';
import { ToolDialog } from './tool-dialog';
import { createContext, useContext, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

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

const Appearance = createContext<{ preferences: Preferences; update: (change: Partial<Preferences>) => void; open: boolean; setOpen: (open: boolean) => void } | null>(
  null,
);

// A wide article has room for the controls beside its text, so changes show while they are open. Elsewhere they open as a dialog.
const wide = matchMedia('(min-width: 1120px)');
const watchWidth = (notify: () => void) => {
  wide.addEventListener('change', notify);
  return () => wide.removeEventListener('change', notify);
};
function useBeside() {
  const { pathname } = useLocation();
  return useSyncExternalStore(watchWidth, () => wide.matches) && /^\/wiki\/[^/]+(\/(compare|history))?$/.test(pathname);
}

export function AppearanceProvider({ children }: { children: ReactNode }) {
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
  return <Appearance.Provider value={{ preferences, update, open, setOpen }}>{children}</Appearance.Provider>;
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
  const { open, setOpen } = useContext(Appearance)!;
  const beside = useBeside();
  return (
    <>
      <button
        id='appearance-button'
        className='appearance-button'
        type='button'
        aria-haspopup={beside ? undefined : 'dialog'}
        aria-expanded={beside ? open : undefined}
        aria-label={t('appearance')}
        title={t('appearance')}
        onClick={() => setOpen(!open)}
      >
        Aa
      </button>
      {open && !beside && (
        <ToolDialog title={t('appearance')} done={t('done')} close={() => setOpen(false)}>
          <Controls name='dialog' />
        </ToolDialog>
      )}
    </>
  );
}

export function AppearanceRail() {
  const { t } = useTranslation();
  const { open, setOpen } = useContext(Appearance)!;
  if (!useBeside() || !open) return null;
  const close = () => {
    setOpen(false);
    document.getElementById('appearance-button')?.focus();
  };
  return (
    <aside className='appearance-rail' aria-label={t('appearance')} onKeyDown={(event) => event.key === 'Escape' && close()}>
      <div className='rail-title'>
        <h2>{t('appearance')}</h2>
        <button type='button' aria-label={t('hide_appearance')} onClick={close}>
          {t('hide')}
        </button>
      </div>
      <Controls name='rail' />
    </aside>
  );
}
