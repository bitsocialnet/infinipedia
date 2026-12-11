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
  const onHome = pathname === '/';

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
        {!onHome && <SearchBox compact />}
        <nav className='topbar-nav' aria-label='Main'>
          <NavLink to='/groups'>Groups you follow</NavLink>
          <a href={`${repo}/blob/master/how-it-could-work.md`}>How it works</a>
        </nav>
      </header>
      <p className='demo-note'>The baseline comes from Wikipedia. Planetary Desk signs its editions. The other editorial groups are examples.</p>
      <main id='content' className='content'>
        <Outlet />
      </main>
      <footer className='footer'>
        <p>
          Infinipedia is an idea for an encyclopedia on Bitsocial that nobody owns. Planetary Desk updates travel over IPNS. Individual forks travel in share links. Your
          browser verifies both. Article text comes from English Wikipedia and is available under{' '}
          <a href='https://creativecommons.org/licenses/by-sa/4.0/'>CC BY-SA 4.0</a>; the editorial revisions are under the same license.
        </p>
        <p>
          <a href={repo}>Source and design notes</a>
        </p>
      </footer>
    </div>
  );
}
