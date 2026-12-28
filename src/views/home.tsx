import { useTranslation, Trans } from 'react-i18next';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import pluto from '../assets/pluto.jpg';
import { QuestionList, RandomQuestion } from '../components/guide';
import { DeskFeature } from '../components/planetary-desk';
import { versionCount } from '../components/search-box';
import { Stripes } from '../components/text';
import { curatedArticles } from '../data/articles';
import { guides, guideForTitle } from '../data/guides';
import { planetaryTitles } from '../data/planetary-baselines';
import { pathForTitle } from '../lib/article';
import { useEdition } from '../lib/edition-store';

const featured = ['llama', 'rome', 'industrial-wages', 'hubble', 'serial-comma'].map((slug) => guides.find((entry) => entry.slug === slug)!);

function PlutoFeature() {
  const { t } = useTranslation();
  const [physical, setPhysical] = useState(true);
  return (
    <section className='pluto-feature' aria-label={t('two_definitions_of_a_planet')}>
      <div className='feature-copy'>
        <h1 aria-live='polite'>
          <span className='visually-hidden'>Infinipedia. {physical ? t('under_the_geophysical_proposal_pluto_is_a') : t('under_the_iau_definition_pluto_is_a')}</span>
          <span aria-hidden='true'>
            <Trans i18nKey='pluto_definition' components={{ term: <span className='term' />, change: physical ? <del /> : <ins /> }} />
          </span>
        </h1>
        <div className='definition-choice' role='group' aria-label={t('choose_a_definition')}>
          <button type='button' aria-pressed={!physical} onClick={() => setPhysical(false)}>
            {t('iau_definition')}
          </button>
          <button type='button' aria-pressed={physical} onClick={() => setPhysical(true)}>
            {t('geophysical_proposal')}
          </button>
        </div>
        <p className='feature-explanation' aria-live='polite'>
          {physical ? t('plutos_gravity_pulls_it_into_a_nearly') : t('pluto_shares_its_orbits_neighbourhood_with_other')}
        </p>
        <div className='feature-actions'>
          <Link className='fork-primary' to='/wiki/Pluto/compare?a=baseline&b=geoscience'>
            {t('why_do_they_disagree')}
          </Link>
          <Link to={'/wiki/Pluto?v=' + (physical ? 'geoscience' : 'baseline') + '&edit=1'}>{t('write_your_version')}</Link>
        </div>
      </div>
      <figure className='pluto-portrait'>
        <img src={pluto} alt={t('plutos_bright_heart_shaped_region_in_the')} width='960' height='960' fetchPriority='high' />
        <figcaption>
          <a
            href='https://commons.wikimedia.org/wiki/File:Pluto_in_True_Color_-_High-Res.jpg'
            title='NASA, Johns Hopkins University Applied Physics Laboratory, Southwest Research Institute and Alex Parker'
          >
            {t('new_horizons_2015_image_credits')}
          </a>
        </figcaption>
      </figure>
    </section>
  );
}

export function HomePage() {
  const { t } = useTranslation();
  const { edition } = useEdition();
  return (
    <div className='home'>
      <title>{t('infinipedia_an_encyclopedia_you_can_rewrite')}</title>
      <p className='mission'>{t('an_encyclopedia_you_can_rewrite_compare_versions')}</p>
      <PlutoFeature />
      <section className='more-questions'>
        <header>
          <h2>{t('more_questions')}</h2>
          <RandomQuestion />
        </header>
        <QuestionList entries={featured} />
        <Link className='all-questions' to='/discover'>
          {t('all_questions', { number: guides.length })}
        </Link>
      </section>
      <div className='edition-shelf'>
        <DeskFeature />
        <section className='home-section'>
          <h2>{t('inside_the_example_editions')}</h2>
          <ul className='contested'>
            {Object.entries(curatedArticles).map(([title, article]) => {
              const planetary = edition && planetaryTitles.includes(title);
              return (
                <li key={title}>
                  <Link to={'/wiki/' + pathForTitle(title)}>
                    <span className='contested-title'>{title}</span>
                    <span className='contested-meta'>
                      <Stripes
                        ids={[
                          'baseline',
                          // One bar per version. Groups that share a revision share its first bar.
                          ...new Map(article.index.toReversed().map((entry) => [entry.revision, entry.group])).values(),
                          ...(guideForTitle(title) ? ['guides' as const] : []),
                          ...(planetary ? ['planetary' as const] : []),
                        ]}
                      />
                      {t('versions_number', { number: versionCount(title, !!edition) })}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className='home-note'>
            {t('these_excerpts_include_examples_of_how_different')} <Link to='/groups'>{t('choose_your_editors')}</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
