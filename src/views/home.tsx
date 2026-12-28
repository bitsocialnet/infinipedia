import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import pluto from '../assets/pluto.jpg';
import { QuestionList } from '../components/guide';
import { SearchBox } from '../components/search-box';
import { guides } from '../data/guides';
import { useGuideLabels } from '../lib/guide-labels';
import { modelsPath } from '../site';

const featured = ['tomato', 'rome', 'internet', 'mountain', 'university', 'shakespeare'].map((slug) => guides.find((entry) => entry.slug === slug)!);

// The same switch the articles have, on one sentence.
function PlutoExample() {
  const { t } = useTranslation();
  const { sideLabel } = useGuideLabels();
  const [planet, setPlanet] = useState(false);
  return (
    <section className='example' aria-labelledby='example-title'>
      <figure>
        <img src={pluto} alt={t('plutos_bright_heart_shaped_region_in_the')} width='960' height='960' fetchPriority='high' />
        <figcaption>
          <a href='https://commons.wikimedia.org/wiki/File:Pluto_in_True_Color_-_High-Res.jpg'>NASA/JHUAPL/SwRI/Alex Parker</a>
        </figcaption>
      </figure>
      <div>
        <h2 id='example-title'>Pluto</h2>
        <div className='switch' role='group' aria-label={t('choose_a_point_of_view')}>
          {[false, true].map((value) => (
            <button key={String(value)} type='button' aria-pressed={planet === value} onClick={() => setPlanet(value)}>
              {sideLabel(guides[0], Number(value))}
            </button>
          ))}
        </div>
        <p aria-live='polite'>{planet ? t('pluto_as_a_planet') : t('pluto_as_a_dwarf_planet')}</p>
        <Link to={'/wiki/Pluto?v=' + (planet ? 'planetary' : 'baseline')}>{t('read_the_article')}</Link>
      </div>
    </section>
  );
}

export function HomePage() {
  const { t } = useTranslation();
  return (
    <div className='home'>
      <title>{t('home_title')}</title>
      <h1>{t('home_heading')}</h1>
      <p className='lede'>{t('home_explanation')}</p>
      <SearchBox />
      <PlutoExample />
      <section>
        <h2>{t('people_disagree_about')}</h2>
        <QuestionList entries={featured} />
        <p className='more-links'>
          <Link to='/discover'>{t('see_all')}</Link>
          <a href={modelsPath}>{t('which_ai_models_are_open_source')}</a>
        </p>
      </section>
    </div>
  );
}
