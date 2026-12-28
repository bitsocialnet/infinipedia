import { repository } from '../../src/site.ts';
import { html } from './html.ts';
import type { Page } from './layout.ts';

const docs = repository + '/blob/master/docs/';

export const aboutPage = (): Page => ({
  path: 'about/',
  title: 'How Infinipedia works',
  description: 'Read Wikipedia as usual. Where informed people disagree, see the exact words that differ, check the sources and choose whose version you read.',
  card: {
    file: 'about',
    heading: 'How Infinipedia works',
    answers: [{ text: 'Read any article' }, { text: 'Compare versions' }, { text: 'Choose your editors' }],
  },
  body: html`<article class="question question-page prose-page">
    <h1>How Infinipedia works</h1>
    <p class="question-answer">
      You read English Wikipedia as usual. Where informed people disagree, you see the exact words that differ, check the sources and choose whose version comes first.
    </p>

    <h2>Read, compare, rewrite</h2>
    <ul>
      <li>Every article starts as the current Wikipedia text. Reading never needs an account.</li>
      <li>Anyone can rewrite a paragraph, give a reason and cite a source. The original article on Wikipedia does not change.</li>
      <li>You sign your version in your browser and get a link. Whoever opens it sees your words beside the original.</li>
      <li>Follow an edition or a group and its versions open first for you. Everyone else keeps reading what they chose.</li>
    </ul>

    <h2>Groups</h2>
    <p>
      A group is a set of editors with their own rules. It runs on <a href="https://bitsocial.net">Bitsocial</a>, on a computer its owner controls, and we cannot edit it
      or remove it. Anyone can send a group a version. It waits in a public queue until one of the group’s editors approves or rejects it. Published versions can be
      discussed.
    </p>
    <p>Groups are new. You need a group’s address to open one, and there is no directory yet. <a href="${docs}groups.md">Start your own group</a></p>

    <h2>What a signature tells you</h2>
    <p>
      It proves that one key signed exactly these words. It does not prove who holds the key, that a display name is real or that a claim is true. For that you need the
      source, so every version links to one.
    </p>

    <h2 id="rules">Our editorial rules</h2>
    <p>These rules cover the pages we write ourselves, such as <a href="../q/">Questions</a>. Other editors set their own.</p>
    <ol>
      <li><strong>Say where opinion leans.</strong> Two answers side by side do not have equal support. When most experts agree, the page says so in its opening.</li>
      <li>
        <strong>Name the kind of disagreement.</strong> People can disagree about a definition, a measurement, a cause or a priority. Many arguments shrink once you know
        which.
      </li>
      <li><strong>Point to the words.</strong> Each side links to the phrase we rely on. A script checks that the phrase is still in the source.</li>
      <li><strong>Say what we don’t know.</strong> Gaps, old evidence and conflicting sources are listed on the page.</li>
      <li><strong>Leave private lives alone.</strong> We don’t write pages about the character or private life of living people.</li>
      <li>
        <strong>Fix mistakes in public.</strong> <a href="${repository}/issues">Report one</a>, or publish your own version. Every change to our pages is in the project’s
        history.
      </li>
    </ol>

    <h2>How we use AI</h2>
    <p>
      The questions and the AI model pages were drafted with AI. No named editor has reviewed them yet, and each page says so. The script finds a quoted phrase in its
      source. It cannot tell whether the phrase supports the claim, so a person still has to read it.
    </p>
    <p>
      Anyone who signs a new version says whether AI wrote any of it and whether they checked it. That is the writer’s own statement. We cannot verify it, and a wrong one
      stays signed under their key.
    </p>

    <h2>What does not work yet</h2>
    <ul>
      <li>Only English Wikipedia is available. The menus come in ten languages.</li>
      <li>Email sign-up is closed. You can make a key on your device instead.</li>
      <li>There is no search across groups, no feed and no way to endorse a version.</li>
      <li>Article text comes from Wikipedia’s own servers, so reading stops if they are unreachable.</li>
    </ul>
    <p>
      The code is open source and you can run your own copy. <a href="${repository}">Source code</a> · <a href="${docs}roadmap.md">What comes next</a> ·
      <a href="${docs}questions-we-expect.md">Hard questions and our answers</a>
    </p>
  </article>`,
});
