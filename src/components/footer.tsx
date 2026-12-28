import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { generalDiscussion, modelsPath, repository } from '../site';
import { openBugReport } from './bug-report-button';
import { LanguageSelect } from './language-select';

// scripts/pages/layout.ts repeats this footer for the pages that work without JavaScript.
export function Footer() {
  const { t } = useTranslation();
  const docs = repository + '/blob/master/docs/';
  return (
    <footer className='footer'>
      <div className='footer-columns'>
        <div className='footer-notice'>
          <p>
            <Trans i18nKey='footer_notice' components={{ license: <a href='https://creativecommons.org/licenses/by-sa/4.0/' /> }} />
          </p>
          <p>
            <Trans i18nKey='free_software' components={{ license: <a href={repository + '/blob/master/LICENSE'} /> }} />
          </p>
        </div>
        <section>
          <h2>{t('reading')}</h2>
          <ul>
            <li>
              <Link to='/discover'>{t('browse')}</Link>
            </li>
            <li>
              <a href={modelsPath}>{t('which_ai_models_are_open_source')}</a>
            </li>
            <li>
              <Link to='/groups'>{t('points_of_view')}</Link>
            </li>
            <li>
              <Link to='/library'>{t('saved')}</Link>
            </li>
          </ul>
        </section>
        <section>
          <h2>{t('taking_part')}</h2>
          <ul>
            <li>
              <Link to={'/group/' + generalDiscussion.address}>{t('recent_discussions')}</Link>
            </li>
            <li>
              <a href={docs + 'groups.md'}>{t('start_your_own_community')}</a>
            </li>
            <li>
              <a href='about/#rules'>{t('editorial_rules')}</a>
            </li>
            <li>
              <button type='button' aria-haspopup='dialog' onClick={openBugReport}>
                {t('report_a_bug')}
              </button>
            </li>
            <li>
              <a href={repository}>{t('source_code')}</a>
            </li>
          </ul>
        </section>
        <section>
          <h2>{t('about')}</h2>
          <ul>
            <li>
              <a href='about/'>{t('how_it_works')}</a>
            </li>
            <li>
              <a href={docs + 'roadmap.md'}>{t('what_comes_next')}</a>
            </li>
            <li>
              <a href='about/#privacy'>{t('privacy')}</a>
            </li>
            <li>
              <Link to='/settings'>{t('settings')}</Link>
            </li>
          </ul>
        </section>
      </div>
      <div className='footer-base'>
        <a className='powered-by' href='https://bitsocial.net'>
          <img src='bitsocial.png' alt='' width={20} height={20} />
          {t('powered_by_bitsocial')}
        </a>
        <LanguageSelect />
      </div>
    </footer>
  );
}
