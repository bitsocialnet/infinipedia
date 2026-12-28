import checks from '../../src/data/source-checks.json' with { type: 'json' };
import { guides, type Guide } from '../../src/data/guides.ts';
import { questionPath } from '../../src/site.ts';
import { sourceLink, type Source } from '../../src/lib/source-text.ts';
import { html } from './html.ts';
import type { Page } from './layout.ts';

export const articlePath = (title: string) => '#/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'));
export const longDate = (day: string) => new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const checkedOn = ({ url, passage }: Source) => (checks as Record<string, string>)[url + ' ' + passage];

export function citation(source: Source) {
  const day = checkedOn(source);
  const note = day ? `Passage found in this source on ${longDate(day)}` : source.passage && 'This source blocks automatic checks. Open it to confirm.';
  return html`<p class="source-line">
    <a href="${sourceLink(source)}" rel="noreferrer">${source.label}</a>
    ${note && html`<small>${note}</small>`}
  </p>`;
}

export const questionLinks = (entries: { slug: string; question: string }[], root: string) =>
  html`<ul class="question-list">
    ${entries.map(
      ({ slug, question }) =>
        html`<li>
          <a href="${root}${questionPath(slug)}">${question}</a>
        </li>`,
    )}
  </ul>`;

export const howMade = (root: string) =>
  html`<section class="how-made">
    <h2>How this page was made</h2>
    <p>
      Written by Infinipedia with AI. A script checked that each quoted phrase is in its source. No named editor has reviewed this page yet, so open the sources before
      you rely on it. Nobody cited here wrote or endorsed it. <a href="${root}about/#rules">Our editorial rules</a>
    </p>
  </section>`;

// Where the reader opens one side of a question. Planetary Desk writes the case for Pluto; every other side has its own opening.
export function sideLink({ title, sides }: Guide, index: number) {
  const view = sides[index].opening ? `side-${index + 1}` : index ? 'planetary' : 'baseline';
  return `${articlePath(title)}?v=${view}`;
}

function guidePage(guide: Guide): Page {
  const root = '../../';
  const article = root + articlePath(guide.title);
  const related = guides.filter((other) => other !== guide && other.topic === guide.topic);
  return {
    path: questionPath(guide.slug),
    title: guide.question,
    description: guide.lead,
    card: { file: guide.slug, heading: guide.question, answers: guide.sides.map(({ label, source }) => ({ text: label, note: source.label })) },
    body: html`<article class="question question-page">
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${root}q/">Browse</a></nav>
      <h1>${guide.question}</h1>
      <p class="question-answer">${guide.lead}</p>
      <div class="two-readings">
        ${guide.sides.map(
          (side, index) =>
            html`<section>
              <h2>${side.label}</h2>
              <p>${side.body}</p>
              ${citation(side.source)}
              <a class="button" href="${root}${sideLink(guide, index)}">Read the article from this point of view</a>
            </section>`,
        )}
      </div>
      <div class="lead-actions">
        <a href="${article}/compare?a=${guide.sides[0].opening ? 'side-1' : 'baseline'}&b=${guide.sides[1].opening ? 'side-2' : 'planetary'}">Compare side by side</a>
        <a href="${article}?v=baseline&edit=1">Add your point of view</a>
        <button type="button" class="text-button" data-copy hidden>Copy link</button>
      </div>
      <h2>More in ${guide.topic}</h2>
      ${questionLinks(related, root)} ${howMade(root)}
    </article>`,
  };
}

export const guidePages = () => guides.map(guidePage);

export function indexPage(): Page {
  const topics = [...new Set(guides.map((guide) => guide.topic))].sort();
  return {
    path: 'q/',
    title: 'Articles with more than one point of view',
    description: `${guides.length} questions where informed people disagree. Each one shows both points of view and the sources behind them.`,
    card: {
      file: 'questions',
      heading: 'Articles with more than one point of view',
      answers: [{ text: 'Read both sides' }, { text: 'Check the sources' }, { text: 'Add your own' }],
    },
    body: html`<div class="question question-page">
      <h1>Articles with more than one point of view</h1>
      <p class="question-answer">Every other article opens with Wikipedia’s text, and anyone can add a point of view.</p>
      <div class="subjects">
        ${topics.map(
          (topic) =>
            html`<section>
              <h2>${topic}</h2>
              ${questionLinks(
                [
                  ...guides.filter((guide) => guide.topic === topic),
                  ...(topic === 'Technology' ? [{ slug: 'open-source-ai', question: 'Which AI models are open source?' }] : []),
                ],
                '../',
              )}
            </section>`,
        )}
      </div>
      ${howMade('../')}
    </div>`,
  };
}
