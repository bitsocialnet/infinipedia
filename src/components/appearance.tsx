import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

const options = {
  text: { small: 'Small', standard: 'Standard', large: 'Large' },
  width: { standard: 'Standard', wide: 'Wide' },
  color: { auto: 'Automatic', light: 'Light', dark: 'Dark' },
};
const labels = { text: 'Text', width: 'Width', color: 'Color' };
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
  const [preferences, setPreferences] = useState(load);
  const dialog = useRef<HTMLDialogElement>(null);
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
    <Appearance.Provider value={{ preferences, update, open: () => dialog.current?.showModal() }}>
      {children}
      <dialog
        ref={dialog}
        className='tools-dialog'
        aria-labelledby='appearance-title'
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <div className='rail-title'>
            <h2 id='appearance-title'>Appearance</h2>
            <button type='button' onClick={() => dialog.current?.close()}>
              Done
            </button>
          </div>
          <Controls name='dialog' />
        </div>
      </dialog>
    </Appearance.Provider>
  );
}

function Controls({ name }: { name: string }) {
  const { preferences, update } = useContext(Appearance)!;
  return (
    <div className='appearance-settings'>
      {(Object.keys(options) as Setting[]).map((setting) => (
        <fieldset key={setting}>
          <legend>{labels[setting]}</legend>
          {Object.entries(options[setting]).map(([value, label]) => (
            <label key={value}>
              <input type='radio' name={name + '-' + setting} value={value} checked={preferences[setting] === value} onChange={() => update({ [setting]: value })} />
              {label}
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  );
}

export function AppearanceButton() {
  const { open } = useContext(Appearance)!;
  return (
    <button className='appearance-button' aria-haspopup='dialog' type='button' aria-label='Appearance' title='Appearance' onClick={open}>
      Aa
    </button>
  );
}

export function AppearanceRail() {
  const { preferences, update } = useContext(Appearance)!;
  const { hidden } = preferences;
  return (
    <aside className={'appearance-rail' + (hidden ? ' collapsed' : '')} aria-label='Appearance'>
      <div className='rail-title'>
        {!hidden && <h2>Appearance</h2>}
        <button
          type='button'
          aria-expanded={!hidden}
          aria-label={hidden ? 'Show appearance' : 'Hide appearance'}
          title={hidden ? 'Show appearance' : undefined}
          onClick={() => update({ hidden: !hidden })}
        >
          {hidden ? 'Aa' : 'Hide'}
        </button>
      </div>
      {!hidden && <Controls name='rail' />}
    </aside>
  );
}
