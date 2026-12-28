import { definitions, models, modelsAsOf, tests, type Model, type Test } from '../../src/data/models.ts';
import { modelsPath, questionPath } from '../../src/site.ts';
import { html } from './html.ts';
import type { Page } from './layout.ts';
import { articlePath, citation, howMade, longDate } from './questions.ts';

const question = (model: Model) => `Is ${model.short} open source?`;
const choices: { id: Test; label: string; detail: string }[] = [
  { id: 'maker', label: 'The maker’s word', detail: 'The maker itself says “open source” or “fully open”.' },
  { id: 'license', label: 'The license', detail: 'The weights come under a license the Open Source Initiative has approved.' },
  { id: 'recipe', label: 'The whole recipe', detail: 'An approved license, plus the training code and data. This is our reading of the Open Source AI Definition.' },
];
const passing = (test: Test) => models.filter(tests[test]).length;
const month = (released: string) => new Date(released.slice(0, 7) + '-15T00:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

function modelPage(model: Model): Page {
  const root = '../../';
  const facts = [
    {
      term: 'License',
      value: model.license.name,
      detail: model.license.osiApproved ? 'Approved by the Open Source Initiative' : 'Not approved by the Open Source Initiative',
      source: { label: 'License text', url: model.license.url },
    },
    { term: 'Limits', value: model.restrictions.summary, source: { label: 'Where it says so', ...model.restrictions } },
    { term: 'Weights', value: model.weights.available ? 'You can download them.' : 'Not available.', source: { label: 'Download page', url: model.weights.url } },
    { term: 'Training data', value: model.trainingData.summary, status: model.trainingData.status, source: { label: 'Evidence', ...model.trainingData } },
    { term: 'Training code', value: model.trainingCode.summary, status: model.trainingCode.status, source: { label: 'Evidence', ...model.trainingCode } },
  ];
  return {
    path: questionPath(model.slug),
    title: question(model),
    description: model.answer,
    card: {
      file: model.slug,
      heading: question(model),
      answers: [
        { text: model.makerCallsIt.heading, note: 'What the maker says' },
        { text: model.otherReading.heading, note: 'What others say' },
      ],
    },
    body: html`<article class="question question-page">
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${root}q/">Questions</a> / <a href="${root}${modelsPath}">Open-source AI</a></nav>
      <h1>${question(model)}</h1>
      <p class="question-answer">${model.answer}</p>
      <div class="two-readings">
        ${[model.makerCallsIt, model.otherReading].map(
          (side) =>
            html`<section>
              <h2>${side.heading}</h2>
              <p>${side.summary}</p>
              ${citation(side)}
            </section>`,
        )}
      </div>
      <h2>What you actually get</h2>
      <dl class="model-facts">
        ${facts.map(
          ({ term, value, detail, status, source }) =>
            html`<div>
              <dt>${term}</dt>
              <dd>
                ${status && html`<strong>${status[0].toUpperCase() + status.slice(1)}.</strong> `}${value} ${detail && html`<span>${detail}.</span>`} ${citation(source)}
              </dd>
            </div>`,
        )}
      </dl>
      <p class="model-release">This page covers ${model.name}, released by ${model.maker} in ${month(model.released)}. Facts as of ${longDate(modelsAsOf)}.</p>
      <h2>What we are not sure about</h2>
      <ul class="unsure">
        ${model.uncertain.map((line) => html`<li>${line}</li>`)}
      </ul>
      <section class="guide-lead">
        <h2>Disagree, or know a better source?</h2>
        <p>Rewrite any paragraph of ${model.wikipediaTitle}, cite your source and send the result as a signed link. You don’t need an account.</p>
        <div class="lead-actions">
          <a class="fork-primary" href="${root}${articlePath(model.wikipediaTitle)}?v=baseline&edit=1&full=1">Write your version</a>
          <a href="${root}${modelsPath}">Compare ${models.length} models</a>
          <button type="button" class="text-button" data-copy hidden>Copy link to this page</button>
        </div>
      </section>
      ${howMade(root)}
    </article>`,
  };
}

function overview(): Page {
  const root = '../../';
  const counts = choices.map(({ id }) => passing(id));
  return {
    path: modelsPath,
    title: 'Which AI models are open source?',
    description: `It depends on whose definition you use. Of ${models.length} well-known models you can download, ${counts[0]} are called open source or fully open by their makers, ${counts[1]} have an approved license and ${counts[2]} publish the whole recipe.`,
    card: {
      file: 'open-source-ai',
      heading: 'Which AI models are open source?',
      answers: choices.map(({ id, label }) => ({ text: `${passing(id)} of ${models.length}`, note: label })),
    },
    body: html`<div class="question question-page">
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${root}q/">Questions</a> / Technology</nav>
      <h1>Which AI models are open source?</h1>
      <p class="question-answer">It depends on whose definition you use. Pick one and the table changes.</p>
      <div class="model-table">
        <fieldset>
          <legend>Judge by</legend>
          ${choices.map(
            ({ id, label, detail }, index) =>
              html`<label>
                <input type="radio" name="test" value="${id}" id="by-${id}" ${index === 1 ? html` checked` : html``} />
                <span><strong>${label}</strong> <b>${passing(id)} of ${models.length}</b><small>${detail}</small></span>
              </label>`,
          )}
        </fieldset>
        <table>
          <caption class="visually-hidden">
            ${models.length} downloadable AI models and whether each passes the chosen test
          </caption>
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Open source?</th>
              <th scope="col">Maker says</th>
              <th scope="col">License</th>
              <th scope="col">Training data</th>
              <th scope="col">Training code</th>
            </tr>
          </thead>
          <tbody>
            ${models.map(
              (model) =>
                html`<tr>
                  <th scope="row"><a href="${root}${questionPath(model.slug)}">${model.short}</a><small>${model.maker}</small></th>
                  <td>${choices.map(({ id }) => html`<span class="by-${id} ${tests[id](model) ? 'pass' : 'fail'}">${tests[id](model) ? 'Yes' : 'No'}</span>`)}</td>
                  <td data-label="Maker says">“${model.makerCallsIt.term}”</td>
                  <td data-label="License">${model.license.name}</td>
                  <td data-label="Training data">${model.trainingData.status}</td>
                  <td data-label="Training code">${model.trainingCode.status}</td>
                </tr>`,
            )}
          </tbody>
        </table>
      </div>
      <p class="model-release">
        “Described” means the maker names kinds of data but does not publish them. These are our readings of the sources on each page, not rulings by the Open Source
        Initiative. Facts as of ${longDate(modelsAsOf)}.
      </p>
      <h2>Why the definitions differ</h2>
      <div class="two-readings">
        <section>
          <h3>The Open Source Initiative wants the recipe</h3>
          <p>${definitions.osaid.summary}</p>
          ${citation({ label: 'Open Source AI Definition', ...definitions.osaid })}
        </section>
        <section>
          <h3>The Free Software Foundation wants the data too</h3>
          <p>${definitions.fsf.summary}</p>
          ${citation({ label: 'Free Software Foundation', ...definitions.fsf })}
        </section>
      </div>
      <p class="model-dispute">${definitions.dispute.summary}</p>
      ${citation({ label: 'The Register', ...definitions.dispute })}
      <div class="lead-actions">
        <button type="button" class="text-button" data-copy hidden>Copy link to this page</button>
      </div>
      ${howMade(root)}
    </div>`,
  };
}

export const modelPages = () => [overview(), ...models.map(modelPage)];
