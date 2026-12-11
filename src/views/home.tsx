import { Link } from 'react-router-dom';
import { DeskFeature } from '../components/planetary-desk';
import { planetaryTitles } from '../data/planetary-baselines';
import { useEdition } from '../lib/edition-store';
import { curatedArticles } from '../data/articles';
import { groups, type GroupId } from '../data/groups';
import { wordDiff } from '../lib/align';
import { pathForTitle } from '../lib/article';
import { applyEdits } from '../lib/blocks';
import { SearchBox, versionCount } from '../components/search-box';
import { DiffParts, pigmentVars, Stripes } from '../components/text';

const firstSentence = (text: string) => text.slice(0, text.indexOf(', a ring'));

// The opening sentence of Pluto as the baseline and the Planetary Geoscience Circle publish it.
const pluto = curatedArticles.Pluto;
const baselineSentence = firstSentence(pluto.baseline.text);
const geoscienceSentence = firstSentence(applyEdits(pluto.baseline.text, pluto.revisions[0].edits));
const parts = wordDiff(baselineSentence, geoscienceSentence);

export function HomePage() {
  const { edition } = useEdition();
  const contested = Object.entries(curatedArticles)
    .map(([title, article]) => ({
      title,
      versions: versionCount(title, !!edition),
      publishers: ['baseline', ...article.index.map((entry) => entry.group), ...(edition && planetaryTitles.includes(title) ? ['planetary'] : [])] as GroupId[],
    }))
    .filter((item) => item.versions > 1);
  return (
    <div className='home'>
      <title>Infinipedia – an encyclopedia nobody owns</title>
      <section className='hero' aria-labelledby='hero-heading' style={pigmentVars('baseline', 'geoscience')}>
        <h1 id='hero-heading' className='visually-hidden'>
          Infinipedia
        </h1>
        <figure className='hero-versions'>
          <blockquote>
            <p>
              <DiffParts parts={parts.filter((part) => part.change !== 'added')} />.
            </p>
            <footer>
              <Stripes ids={['baseline']} />
              {groups.baseline.name}
            </footer>
          </blockquote>
          <blockquote>
            <p>
              <DiffParts parts={parts.filter((part) => part.change !== 'removed')} />.
            </p>
            <footer>
              <Stripes ids={['geoscience']} />
              {groups.geoscience.name}
            </footer>
          </blockquote>
          <figcaption>
            <Link to='/wiki/Pluto/compare?a=baseline&b=geoscience'>Why do they disagree?</Link>
          </figcaption>
        </figure>
        <p className='hero-lede'>
          An encyclopedia where editorial groups each publish their own version of the articles they disagree about. You choose whose versions you read, and you can
          always see where they differ.
        </p>
        <SearchBox />
      </section>

      <DeskFeature />
      <section className='home-section' aria-labelledby='contested-heading'>
        <h2 id='contested-heading'>Articles where versions disagree</h2>
        <ul className='contested'>
          {contested.map((article) => (
            <li key={article.title}>
              <Link to={`/wiki/${pathForTitle(article.title)}`}>
                <span className='contested-title'>{article.title}</span>
                <span className='contested-meta'>
                  <Stripes ids={article.publishers} />
                  {article.versions} versions from {article.publishers.length} sources
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className='home-note'>
          Every other title opens the Wikipedia baseline, where no group has published an edit. Most articles look like that: one version, nothing contested.
        </p>
      </section>

      <section className='home-section home-how' aria-labelledby='how-heading'>
        <h2 id='how-heading'>How versions work</h2>
        <p>
          Planetary Desk publishes its choice of article revisions in a signed index under its own IPNS name. Following the group makes its editions your first choice.
          You can change the order in your group settings. Titles the group has not edited fall through to your next choice or to Wikipedia.
        </p>
        <p>
          Revisions are content-addressed and name their parent, so any version’s history can be checked back to the import. Groups that accept the same revision publish
          the same version, and the reader sees them together.
        </p>
        <Link to='/groups'>Choose the groups you follow</Link>
      </section>
    </div>
  );
}
