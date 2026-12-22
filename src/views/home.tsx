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
  const [physical, setPhysical] = useState(true);
  return (
    <section className='pluto-feature' aria-label='Two definitions of a planet'>
      <div className='feature-copy'>
        <h1 aria-live='polite'>
          <span className='visually-hidden'>
            Infinipedia. {physical ? 'Under the geophysical proposal, Pluto is a planet.' : 'Under the IAU definition, Pluto is a dwarf planet.'}
          </span>
          <span aria-hidden='true'>
            Pluto is a <span className='term'>{physical ? <del>dwarf</del> : <ins>dwarf</ins>} planet.</span>
          </span>
        </h1>
        <div className='definition-choice' role='group' aria-label='Choose a definition'>
          <button type='button' aria-pressed={!physical} onClick={() => setPhysical(false)}>
            IAU definition
          </button>
          <button type='button' aria-pressed={physical} onClick={() => setPhysical(true)}>
            Geophysical proposal
          </button>
        </div>
        <p className='feature-explanation' aria-live='polite'>
          {physical
            ? 'Pluto’s gravity pulls it into a nearly round shape. Under a definition proposed by planetary scientists, that makes it a planet wherever it orbits.'
            : 'Pluto shares its orbit’s neighbourhood with other Kuiper belt objects. The International Astronomical Union requires a planet to have cleared that neighbourhood.'}
        </p>
        <div className='feature-actions'>
          <Link className='fork-primary' to='/wiki/Pluto/compare?a=baseline&b=geoscience'>
            Why do they disagree?
          </Link>
          <Link to={'/wiki/Pluto?v=' + (physical ? 'geoscience' : 'baseline') + '&edit=1'}>Write your version</Link>
        </div>
      </div>
      <figure className='pluto-portrait'>
        <img src={pluto} alt='Pluto’s bright, heart-shaped region in the New Horizons photograph' width='960' height='960' fetchPriority='high' />
        <figcaption>
          <a
            href='https://commons.wikimedia.org/wiki/File:Pluto_in_True_Color_-_High-Res.jpg'
            title='NASA, Johns Hopkins University Applied Physics Laboratory, Southwest Research Institute and Alex Parker'
          >
            New Horizons, 2015 · Image credits
          </a>
        </figcaption>
      </figure>
    </section>
  );
}

export function HomePage() {
  const { edition } = useEdition();
  return (
    <div className='home'>
      <title>Infinipedia – an encyclopedia you can rewrite</title>
      <p className='mission'>An encyclopedia you can rewrite. Compare versions, follow editors and share your own changes.</p>
      <PlutoFeature />
      <section className='more-questions'>
        <header>
          <h2>More questions</h2>
          <RandomQuestion />
        </header>
        <QuestionList entries={featured} />
        <Link className='all-questions' to='/discover'>
          Explore all {guides.length} questions
        </Link>
      </section>
      <div className='edition-shelf'>
        <DeskFeature />
        <section className='home-section'>
          <h2>Inside the example editions</h2>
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
                          ...article.index.map((entry) => entry.group),
                          ...(guideForTitle(title) ? ['guides' as const] : []),
                          ...(planetary ? ['planetary' as const] : []),
                        ]}
                      />
                      {versionCount(title, !!edition)} versions
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className='home-note'>
            These excerpts include examples of how different teams might edit and adopt each other’s work. <Link to='/groups'>Choose your editors</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
