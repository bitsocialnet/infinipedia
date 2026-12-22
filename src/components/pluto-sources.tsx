import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export function PlutoSources() {
  const { t } = useTranslation();
  return (
    <aside className='source-note' aria-label={t('sources_for_plutos_classification')}>
      <h3>{t('what_counts_as_a_planet')}</h3>
      <dl>
        <dt>{t('under_the_iau_definition')}</dt>
        <dd>
          {t('a_planet_must_clear_its_orbital_neighbourhood')}{' '}
          <a href='https://www.iau.org/IAU/Iau/News/PR2006/iau-2006-general-assembly-resolution-votes.aspx'>IAU resolutions, 2006</a>
        </dd>
        <dt>{t('under_the_proposed_geophysical_definition')}</dt>
        <dd>
          {t('runyon_and_colleagues_count_worlds_like_pluto')} <a href='https://www.hou.usra.edu/meetings/lpsc2017/pdf/1448.pdf'>Runyon et al., 2017 (PDF)</a>
        </dd>
      </dl>
      <Link to='/wiki/Pluto/history?v=geoscience'>{t('see_the_proposal_to_restore_dwarf_planet')}</Link>
    </aside>
  );
}
