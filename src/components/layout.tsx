import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import logoUrl from '../assets/logo.svg';
import { initializeEdition, refreshEdition, watchEditionUpdates } from '../lib/edition-store';
import { useFollows } from '../lib/follows';
import { SearchBox } from './search-box';

const repo = 'https://github.com/bitsocialnet/infinipedia';

export function Layout() {
  const { pathname } = useLocation();
  const followingDesk = useFollows().includes('planetary');
  useEffect(() => {
    void initializeEdition();
    if (followingDesk) return watchEditionUpdates();
  }, [followingDesk]);
  useEffect(() => {
    if (followingDesk) void refreshEdition();
  }, [followingDesk, pathname]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className='shell'>
      <a className='skip-link' href='#content'>
        Skip to content
      </a>
      <header className='topbar'>
        <Link to='/' className='topbar-logo' aria-label='Infinipedia home'>
          <img src={logoUrl} alt='' width={168} height={36} />
        </Link>
        <SearchBox compact />
        <nav className='topbar-nav' aria-label='Main'>
          <NavLink to='/discover'>Discover</NavLink>
          <NavLink to='/library'>Library</NavLink>
          <NavLink to='/groups' aria-label='Groups you follow'>
            Groups
          </NavLink>
        </nav>
      </header>
      <main id='content' className='content'>
        <Outlet />
      </main>
      <footer className='footer'>
        <p>
          Infinipedia is an experimental encyclopedia for Bitsocial. Edits travel in share links. Planetary Desk signs its editions. Infinipedia Guides uses AI
          assistance. Other built-in groups are examples. Text by English Wikipedia contributors and Infinipedia editors is available under{' '}
          <a href='https://creativecommons.org/licenses/by-sa/4.0/'>CC BY-SA 4.0</a>.
        </p>
        <p>
          <a href={`${repo}/blob/master/how-it-could-work.md`}>How it works</a> · <a href={repo}>Source and design notes</a>
        </p>
      </footer>
    </div>
  );
}
