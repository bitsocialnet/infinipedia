import { useTranslation, Trans } from 'react-i18next';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import logoUrl from '../assets/logo.svg';
import { initializeEdition, refreshEdition, watchEditionUpdates } from '../lib/edition-store';
import { checkIssue, useIssues, useIssueChanges } from '../lib/issue-store';
import { useFollows } from '../lib/follows';
import { isCommunityId } from '../data/groups';
import { checkGroup } from '../lib/community/store';
import { observeAccount } from '../lib/accounts/client';
import { AccountButton } from './account-button';
import { openBugReport } from './bug-report-button';
import { AppearanceButton } from './appearance';
import { LanguageSelect } from './language-select';
import { SearchBox } from './search-box';
import { Bookmark } from './watchlist';

import { repository as repo } from '../site';

export function Layout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const content = useRef<HTMLElement>(null);
  const follows = useFollows();
  const followingDesk = follows.includes('planetary');
  const { entries } = useIssues();
  useIssueChanges();
  useEffect(observeAccount, []);
  useEffect(() => {
    const refresh = () => {
      if (document.hidden) return;
      for (const { issue, mine } of entries) if (!mine && follows.includes(issue.id)) void checkIssue(issue);
      for (const id of follows) if (isCommunityId(id)) void checkGroup(id.slice('community-'.length));
    };
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [entries, follows]);
  useEffect(() => {
    void initializeEdition();
    if (followingDesk) return watchEditionUpdates();
  }, [followingDesk]);
  useEffect(() => {
    if (followingDesk) void refreshEdition();
  }, [followingDesk, pathname]);

  // Reset the page before the reader's section effect scrolls to a pasted Wikipedia anchor.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className='shell'>
      <a
        className='skip-link'
        href='#content'
        onClick={(event) => {
          // The router owns the URL fragment. Leave the article and its query intact.
          event.preventDefault();
          content.current?.focus({ preventScroll: true });
          content.current?.scrollIntoView({ block: 'start' });
        }}
      >
        {t('skip_to_content')}
      </a>
      <header className='topbar'>
        <Link to='/' className='topbar-logo' aria-label={t('infinipedia_home')}>
          <img src={logoUrl} alt='' width={168} height={36} />
        </Link>
        <SearchBox compact />
        <nav className='topbar-nav' aria-label={t('main')}>
          <NavLink to='/discover'>{t('browse')}</NavLink>
          <NavLink to='/library' title={t('saved')} className='topbar-saved'>
            <Bookmark />
            <span>{t('saved')}</span>
          </NavLink>
        </nav>
        <div className='topbar-tools'>
          <AppearanceButton />
          <AccountButton />
        </div>
      </header>
      <main ref={content} id='content' className='content' tabIndex={-1}>
        <Outlet />
      </main>
      <footer className='footer'>
        <p className='footer-notice'>
          <Trans i18nKey='footer_notice' components={{ license: <a href='https://creativecommons.org/licenses/by-sa/4.0/' /> }} />
        </p>
        <p>
          <a href='about/'>{t('how_it_works')}</a>
          <Link to='/groups'>{t('points_of_view')}</Link>
          <a href={repo}>{t('source_code')}</a>
          <button type='button' aria-haspopup='dialog' onClick={openBugReport}>
            {t('report_a_bug')}
          </button>
          <LanguageSelect />
        </p>
      </footer>
    </div>
  );
}
