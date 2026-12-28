<h1 align="center">
  <a href="https://infinipedia.net/">
    <picture>
      <source media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/infinipedia.svg#write">
      <img src="docs/readme/infinipedia.svg" alt="Infinipedia" width="100%">
    </picture>
  </a>
</h1>

<p align="center"><em>An encyclopedia nobody owns. You choose whose version you read.</em></p>

<p align="center">
  <strong><a href="https://infinipedia.net/">Open Infinipedia</a></strong> ·
  <a href="https://infinipedia.net/q/open-source-ai/">Which AI models are open source?</a> ·
  <a href="docs/groups.md">Start a group</a> ·
  <a href="docs/roadmap.md">Roadmap</a> ·
  <a href="#run-locally">Run locally</a>
</p>

**Pluto is a ~~dwarf~~ planet.** One word changes with the definition you use. Compare the arguments, check the sources and decide which version you want to see first.

Infinipedia opens any English Wikipedia article. You can write a different paragraph, cite a source and send it as a signed link. Groups of editors approve versions in public, and you choose whose version opens first. No account is required.

[![Infinipedia comparing ten AI models. A reader can switch between the maker’s word, the license and the whole recipe, and the answers in the table change.](docs/readme/open-source-ai.png)](https://infinipedia.net/q/open-source-ai/)

## Try it

1. Open [Which AI models are open source?](https://infinipedia.net/q/open-source-ai/) and switch between the three definitions. Open a model to see the words each side relies on. **Discover** has 20 more questions. These pages work without JavaScript.
2. Compare [two versions of Pluto](https://infinipedia.net/#/wiki/Pluto/compare?a=baseline&b=planetary). Every word that differs is marked.
3. Search for a title or paste an English Wikipedia address. Try **Tea**. Pluto, Ceres and Eris open on the pinned excerpts Planetary Desk edits. Choose **Read full Wikipedia article** for the live text.
4. Choose **Write a version**, select a paragraph and supply your wording, reason, source and byline. Say whether AI wrote any of it. Preview the difference and sign. The Wikipedia article stays unchanged.
5. Open the resulting link in a different browser. Inspect the source, signature and original passage. Choose **Build on this version** to send a response that retains both writers’ changes. If a link is too long for a messaging app, download the file and open it in **Library → Open a signed file**.
6. Choose **Watch** on a title. In **Library**, use **Check Wikipedia** to compare changes since your last review. **History** lets you check recent edits, open Talk topics and compare against a year ago.

## Make the reader yours

Open **Contents** to jump to a section. On a wide screen the current section stays highlighted on the left as you read. **Appearance** on the right controls text size, column width and automatic, light or dark colors. Use **Aa** to reopen it after hiding it or on smaller screens.

The globe in the header changes the interface language, including the questions on Discover. Choose from English, Italian, Spanish, French, German, Dutch, Brazilian Portuguese, Japanese, Korean and Simplified Chinese. Wikipedia articles, source material and signed versions keep their original wording. Your preferences stay in this browser.

Sign as a guest, or open **Your key** to make a key you can back up and use in other Bitsocial apps. Posting to a group needs one. Email and password sign-up is built and hidden until a public account service exists. [More about accounts](docs/accounts.md). Your library, watchlist and subscriptions stay on this device.

## Follow a group or start one

A group is a Bitsocial community that runs on its owner’s computer. Anyone can propose a version. The queue is public, and an editor approves or rejects each proposal. Only approved versions reach the group’s followers, and they stay readable offline.

Paste a group’s address under **Groups → Open a group**. [Start your own](docs/groups.md) with one settings file. The services that carry group records can be replaced under **Network providers**. There is no directory of groups yet, and we don’t know of a public one to recommend.

## Publish and follow an edition

In **Library**, choose **Create an edition**. Give it a name and editorial principles, select saved versions and sign the first issue. An issue can include work from different writers, with one signed passage per title, up to 12 articles and subject to the link size limit. Each writer keeps their byline and history.

Readers can follow an issue and set priorities under **Groups**. The first available version in that order wins. New readers start with Wikipedia. A signed paragraph stays in place for as long as the paragraph it replaced still stands on Wikipedia, word for word. If that text was edited elsewhere in the article, the page says which revision the version was written for. If the paragraph itself changed, readers get Wikipedia’s text and a link to the saved version, and the editor can sign a new one.

By default, send another link or file for each issue. For automatic updates, enter a public raw GitHub file address such as `https://raw.githubusercontent.com/owner/repo/main/infinipedia.json` before signing. Download the signed JSON and put it at that address yourself. Replace that file with each new issue. Followers’ browsers check on visits, focus and reconnection, with a ten-minute interval between automatic checks in a tab. **Check for new issue** in Groups requests a manual check. A replacement must continue the saved history under the same key. A change of address needs a new link. The app never uploads an issue.

[Planetary Desk](docs/planetary-desk.md) is our own signed edition for Pluto, Ceres and Eris. Infinipedia Guides contains unsigned, AI-assisted summaries. A script [finds each quoted phrase in its source](docs/question-pages.md). No person has reviewed the claims yet. Earlier builds had fictional groups. They are gone, and signed links based on them still open.

## What travels with a link

- A share link carries compressed, signed data after the `#`. Anyone with the full link or file can read the text, previous edits, names and sources. Treat it as public. A valid signature confirms which key signed the data. A display name is self-chosen and the reader still needs to evaluate the source.
- Guest keys belong to this browser profile and site. Losing that key can prevent the next issue. A temporary signature is labeled at creation and a one-off issue cannot receive new releases. Keep copies of important links or files.
- Email registration sends the chosen service an encrypted backup of your Bitsocial key. A hosting node can publish your profile and display name. Signed edits and issues can identify the same author across apps through their public key. Nothing is ever posted to Wikipedia. A version goes to a Bitsocial group only when you propose it there, and that post is public and permanent.
- Search suggestions and articles use English Wikipedia. Checking a watchlist sends watched titles to Wikipedia. Confirming the original text may fetch the cited revision. Photos load from Wikimedia, and followed publishers’ update hosts receive requests. Following or opening a group contacts the [network providers](docs/providers.md). There is no product analytics service.
- The reader extracts prose, headings, links, references, tables, supported formulas and selected credited images. Complex templates and page layouts can differ. Revision comparisons cover the extracted text. Use the full Wikipedia diff to inspect changes to markup, citations, tables or images.
- Links support up to 12 edits of one paragraph, up to 6,000 characters per wording and a compressed token of at most 32,000 characters. Some apps truncate links sooner. A downloaded file carries the same signed data. Neither a file nor a link contains a private key.

## Run locally

With Node.js 22.18+ on the 22.x line or Node.js 24+ and Corepack installed, run these commands from the repository root.

```sh
corepack yarn install --immutable
corepack yarn start
```

For a production build at [127.0.0.1:5247](http://127.0.0.1:5247/), use the following commands.

```sh
corepack yarn build
corepack yarn preview --host 127.0.0.1 --port 5247 --strictPort
```

Loopback links work on the same machine. A reader on another machine needs a reachable app or a copy of this build and the signed file. Use a modern browser with Web Crypto Ed25519 and gzip streams over HTTPS or localhost.

To run the tests, install the test browser once with `corepack yarn playwright install chromium --only-shell`, then run `corepack yarn test`. The suite uses fixtures for Wikipedia, publishers and accounts. Also run `corepack yarn lint` and `corepack yarn type-check`. Two optional tests need local services: [groups](docs/groups.md#test-it) and [accounts](docs/accounts.md#local-integration-check).

## The proposed network

Groups, proposals, approval and discussion work today on [Bitsocial](https://bitsocial.net/#master-plan-phase-5). The rest of this section is the longer-term design: a baseline that doesn’t depend on Wikipedia’s servers, `.bso` names, search across every group, and Bitsocial Chain for voting and payments. The [roadmap](docs/roadmap.md) says what comes first.

Wikipedia's text is already impossible to delete. It is licensed CC BY-SA 4.0, published as public dumps, copied offline by Kiwix and has been mirrored on IPFS. What is centralized is the editorial process: one community of editors and admins settles contested articles, decides which sources count as reliable and publishes one version of each title.

Grokipedia centralizes that process further. Its articles are written by one company's AI model, and its content is licensed under the xAI Community License, which xAI can revoke.

Neither problem is solved by hosting the same single version somewhere harder to take down. Infinipedia makes the version plural instead:

| | Wikipedia | Grokipedia | Infinipedia |
| --- | --- | --- | --- |
| Who writes | Volunteer editors | Grok, xAI's model | Competing editorial groups: human, AI-assisted or AI-run |
| Who settles contested articles | Wikipedia's editors and admins | xAI | Each group for its own version; the reader picks between groups |
| Versions per article | One | One | One per group that edits it, plus the baseline |
| Content license | CC BY-SA 4.0 | xAI Community License; some pages CC BY-SA 4.0 | CC BY-SA 4.0, inherited from the Wikipedia baseline |
| Hosting | Wikimedia Foundation servers | xAI servers | IPFS and each group's own node |
| Can one party stop editing | Yes | Yes | No |

The goal is not an unbiased encyclopedia. Every editor has views. The goal is that biases are plural and visible: on a contested article, the reader sees that versions disagree, sees exactly where, and decides whom to trust.

## Why now

Earlier attempts at a plural or decentralized encyclopedia, such as Citizendium and Larry Sanger's [Encyclosphere](https://encyclosphere.org/), ran into the same wall: maintaining millions of articles takes thousands of editors, and the editors stayed on Wikipedia.

AI changes that cost. Grokipedia showed that one company with a model can produce millions of articles within months. A small group with an AI writer can now look after far more articles than it could by hand. The limit becomes how many drafts its people can check, so [people approve every one](docs/ai-editions.md). Infinipedia also does not ask groups to rewrite everything: every group starts from the Wikipedia baseline and only publishes the articles it changes. See [how-it-could-work.md](how-it-could-work.md#the-baseline-and-overlays).

## What it is not

- **Not a mirror.** Mirroring Wikipedia on IPFS was done years ago. It shows that hosting is easy and that a mirror nobody updates goes stale.
- **Not one community per article.** Every Bitsocial community needs an always-online node. Millions of articles would mean millions of always-online keys, which in practice means one operator. Communities are editorial groups, so their number grows with editors, not articles.
- **Not a Grokipedia mirror.** Grokipedia content is not imported. Its license is revocable and there is no official dump.

## Why IPFS, not a blockchain

A blockchain exists to make everyone agree on one shared state. Infinipedia is designed so nobody has to agree: each group decides its own version and readers choose. Putting articles on a chain would bring back one official version decided by validators or token holders, charge a fee for every edit, and make every node store millions of articles.

The content doesn't need a chain:

- Revisions are content-addressed and signed, so tampering is detectable.
- Each revision names its parent, so history is verifiable.
- Each group's index sits behind its community's key, so only the group can update it.
- Anyone can host any of it.

[Bitsocial Chain](https://chain.bitsocial.net) fits the parts that need global agreement or scarcity:

- `.bso` names for groups.
- Holder-gated voting to rank groups without votes from fake accounts.
- Tips and bounties for editors.
- Optionally, anchoring each group's index CID on the chain, so a group can't show different readers different versions or backdate its history.

Articles live on IPFS; only small global facts go on the chain. That is the same split Bitsocial uses for social media.

## Documents

| Document | Contents |
| --- | --- |
| [Strategy](docs/strategy.md) | Honest verdict, the first topic, the first 100 people and what would change our mind |
| [Roadmap](docs/roadmap.md) | What works, what blocks a launch, next steps and what waits |
| [Questions we expect](docs/questions-we-expect.md) | The hardest questions, honest answers and the launch post |
| [Groups](docs/groups.md) | Start a group, its settings, limits and how it is built |
| [Trust and discovery](docs/trust-and-discovery.md) | Endorsements and ranking that fake accounts can’t raise |
| [AI-assisted editions](docs/ai-editions.md) | Labels, source checks and drafts that people approve |
| [Providers](docs/providers.md) | Replaceable services, and the rules for adding one |
| [Question pages](docs/question-pages.md) | Update, check and review the pages under `/q/` |
| [Product plan](docs/product-plan.md) | Reader and editor milestones |
| [First reader and writer pilot](docs/reader-pilot.md) | Example audiences, five-minute exercise and follow-up decisions |
| [Bitsocial accounts](docs/accounts.md) | Sign in, back up an identity, configure Forge and verify local profile hosting |
| [Translations](docs/agent-playbooks/translations.md) | Add and check interface languages |
| [Publishing Planetary Desk](docs/planetary-desk.md) | The separate IPNS publishing workflow for the signed planetary edition |
| [how-it-could-work.md](how-it-could-work.md) | Revisions, editorial groups, the baseline, edit proposals, the client, search, hosting and Bitsocial Chain |
| [open-questions.md](open-questions.md) | Design decisions not yet made |
| [design/logo](design/logo/README.md) | The logo, its files and how it is built |

## Ecosystem

| Project | Role |
| --- | --- |
| [Bitsocial](https://bitsocial.net) | Protocol docs |
| [BSIPs](https://github.com/bitsocialnet/BSIPs) | Bitsocial Improvement Proposals |
| [bitsocial-indexer](https://github.com/bitsocialnet/bitsocial-indexer) | Indexer |
| [Bitsocial Chain](https://chain.bitsocial.net) ([repo](https://github.com/bitsocialnet/bitsocial-chain)) | Names, voting and payments |
| [WeTube](https://github.com/bitsocialnet/wetube) | Sibling idea-stage repo: YouTube alternative |
| [GitCommons](https://github.com/bitsocialnet/gitcommons) | Sibling idea-stage repo: GitHub alternative |

## License

[GPL-3.0-or-later](LICENSE) for the code. English Wikipedia contributors and Infinipedia editors provide the encyclopedia text under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The reader links back to the original revisions and identifies changes. Images retain their individual credits and licenses.

The home page uses [Pluto in True Color](https://commons.wikimedia.org/wiki/File:Pluto_in_True_Color_-_High-Res.jpg) from New Horizons, credited to NASA, Johns Hopkins University Applied Physics Laboratory, Southwest Research Institute and Alex Parker. The Commons file is marked public domain.
