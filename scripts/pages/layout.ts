import { generalDiscussion, modelsPath, repository, siteOrigin } from '../../src/site.ts';
import { cardAlt } from './cards.ts';
import { html, type Html } from './html.ts';

export type Page = {
  // Folder of the page with a trailing slash, such as q/llama/
  path: string;
  title: string;
  description: string;
  // The preview image in public/cards. Run `corepack yarn cards` after changing one.
  card: { file: string; heading: string; answers: { text: string; note?: string }[] };
  body: Html;
};

export type Assets = { styles: string[]; logo: string };

// These pages work without JavaScript. page.js applies a reader's saved appearance, copies links and turns on the search box.
export function renderPage(page: Page, assets: Assets) {
  const root = '../'.repeat(page.path.split('/').length - 1);
  const docs = repository + '/blob/master/docs/';
  const address = `${siteOrigin}/${page.path}`;
  const image = `${siteOrigin}/cards/${page.card.file}.png`;
  return html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#ffffff" />
        <title>${page.title} – Infinipedia</title>
        <meta name="description" content="${page.description}" />
        <link rel="canonical" href="${address}" />
        <meta property="og:site_name" content="Infinipedia" />
        <meta property="og:type" content="article" />
        <meta property="og:url" content="${address}" />
        <meta property="og:title" content="${page.title}" />
        <meta property="og:description" content="${page.description}" />
        <meta property="og:image" content="${image}" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="${cardAlt(page)}" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="icon" type="image/svg+xml" href="${root}favicon.svg" />
        <script src="${root}page.js"></script>
        ${assets.styles.map((href) => html`<link rel="stylesheet" href="${root}${href}" />`)}
      </head>
      <body>
        <div class="shell">
          <a class="skip-link" href="#content">Skip to content</a>
          <header class="topbar">
            <a class="topbar-logo" href="${root}" aria-label="Infinipedia home"><img src="${root}${assets.logo}" alt="" width="168" height="36" /></a>
            <form class="search" role="search" data-search="${root}" hidden>
              <div class="search-field">
                <input type="search" name="title" required autocomplete="off" placeholder="Search articles" aria-label="Search articles" />
                <button type="submit">Search</button>
              </div>
            </form>
            <nav class="topbar-nav" aria-label="Main">
              <a href="${root}q/">Browse</a>
              <a href="${root}#/library">Saved</a>
            </nav>
          </header>
          <main id="content" class="content" tabindex="-1">${page.body}</main>
          <footer class="footer">
            <div class="footer-columns">
              <div class="footer-notice">
                <p>
                  Articles come from Wikipedia. Other points of view come from their own writers. All text is under
                  <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Infinipedia is not affiliated with Wikipedia.
                </p>
                <p>Infinipedia is free software under <a href="${repository}/blob/master/LICENSE">GPL-3.0-or-later</a>.</p>
              </div>
              <section>
                <h2>Reading</h2>
                <ul>
                  <li><a href="${root}q/">Browse</a></li>
                  <li><a href="${root}${modelsPath}">Which AI models are open source?</a></li>
                  <li><a href="${root}#/groups">Points of view</a></li>
                  <li><a href="${root}#/library">Saved</a></li>
                </ul>
              </section>
              <section>
                <h2>Taking part</h2>
                <ul>
                  <li><a href="${root}#/group/${generalDiscussion.address}">Recent discussions</a></li>
                  <li><a href="${docs}groups.md">Start your own community</a></li>
                  <li><a href="${root}about/#rules">Editorial rules</a></li>
                  <li><a href="${repository}/issues">Report a bug</a></li>
                  <li><a href="${repository}">Source code</a></li>
                </ul>
              </section>
              <section>
                <h2>About</h2>
                <ul>
                  <li><a href="${root}about/">How it works</a></li>
                  <li><a href="${docs}roadmap.md">What comes next</a></li>
                  <li><a href="${root}about/#privacy">Privacy</a></li>
                  <li><a href="${root}#/settings">Settings</a></li>
                </ul>
              </section>
            </div>
            <div class="footer-base">
              <a class="powered-by" href="https://bitsocial.net"><img src="${root}bitsocial.png" alt="" width="20" height="20" />Powered by Bitsocial</a>
            </div>
          </footer>
        </div>
      </body>
    </html>`.text.replace(/\n\s+/g, '\n');
}
