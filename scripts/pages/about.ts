import { repository } from '../../src/site.ts';
import { html } from './html.ts';
import type { Page } from './layout.ts';

const docs = repository + '/blob/master/docs/';

export const aboutPage = (): Page => ({
  path: 'about/',
  title: 'How Infinipedia works',
  description: 'Read any Wikipedia article. Where people disagree, switch to another point of view, compare the exact words and check the sources.',
  card: {
    file: 'about',
    heading: 'How Infinipedia works',
    answers: [{ text: 'Read any article' }, { text: 'Switch point of view' }, { text: 'Add your own' }],
  },
  body: html`<article class="question question-page prose-page">
    <h1>How Infinipedia works</h1>
    <p class="question-answer">
      On Wikipedia, one group of editors has to agree on one text. On Infinipedia the same article can have several points of view, and you choose which one you read.
    </p>

    <h2>Reading</h2>
    <ul>
      <li>Every article opens with the current Wikipedia text. You don’t need an account.</li>
      <li>When an article has other points of view, a button beside the title lists them. The highlighted text is what they changed.</li>
      <li>Compare puts two points of view side by side and shows only the words that differ.</li>
      <li>You can choose which point of view opens first for you. Nobody else’s page changes.</li>
    </ul>

    <h2>Adding your point of view</h2>
    <ul>
      <li>Choose Edit on any article, rewrite a paragraph, give a reason and link to a source. Wikipedia itself does not change.</li>
      <li>You get a link to share. Whoever opens it sees your text, your source and the original.</li>
      <li>Nobody can change your text without breaking that link. Anyone can choose any name, though, so check the source and not the name.</li>
    </ul>

    <h2>Communities</h2>
    <p>
      A community is a group of people who publish a point of view together, with their own rules. Anyone can suggest an edit, and it waits in public until one of the
      community’s editors approves or rejects it. Communities run on <a href="https://bitsocial.net">Bitsocial</a>, on their owner’s computer, so we cannot edit or remove
      them. They are new, and there is no list of them yet. <a href="${docs}groups.md">Start your own community</a>
    </p>

    <h2 id="rules">Our editorial rules</h2>
    <p>These rules cover the pages we write ourselves, such as <a href="../q/">these articles</a>. Other writers set their own.</p>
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
        <strong>Fix mistakes in public.</strong> <a href="${repository}/issues">Report one</a>, or add your own point of view. Every change to our pages is in the
        project’s history.
      </li>
    </ol>

    <h2>How we use AI</h2>
    <p>
      We wrote our own pages with AI. No named editor has reviewed them yet, and each page says so. The script finds a quoted phrase in its source. It cannot tell whether
      the phrase supports the claim, so a person still has to read it.
    </p>
    <p>Anyone who adds a point of view says whether AI wrote any of it and whether they checked it. That is the writer’s own statement, and we cannot verify it.</p>

    <h2 id="privacy">Privacy</h2>
    <ul>
      <li>
        We use no analytics, advertising or tracking cookies. The company that hosts this website sees your IP address and which files you load, as with any website.
      </li>
      <li>Article text, pictures and search suggestions come from Wikipedia’s servers, so they can see what you look up.</li>
      <li>When you open a community or a Discussion tab, your browser connects to other computers. They can see your IP address and which community you asked for.</li>
      <li>Your settings, saved articles and recovery key stay in your browser. Clearing the site’s data deletes them.</li>
      <li>An edit, post or reply you send is public. You can remove it from Infinipedia, but other computers may keep copies.</li>
    </ul>

    <h2>What does not work yet</h2>
    <ul>
      <li>Only English Wikipedia is available. The menus come in ten languages.</li>
      <li>Email sign-up is closed. You can create an account on your device instead.</li>
      <li>You cannot search communities or see which points of view other people prefer.</li>
      <li>Article text comes from Wikipedia’s own servers, so reading stops if they are unreachable.</li>
    </ul>
    <p>
      The code is open source and you can run your own copy. <a href="${repository}">Source code</a> · <a href="${docs}roadmap.md">What comes next</a> ·
      <a href="${docs}questions-we-expect.md">Hard questions and our answers</a>
    </p>
  </article>`,
});
