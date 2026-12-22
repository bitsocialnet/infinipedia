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
  <strong><a href="https://infinipedia.net/">Public demo</a></strong> ·
  <a href="https://infinipedia.net/#/wiki/Pluto/compare?a=baseline&amp;b=geoscience">Compare Pluto</a> ·
  <a href="docs/product-plan.md">Product plan</a> ·
  <a href="how-it-could-work.md">How it could work</a> ·
  <a href="#run-locally">Run locally</a>
</p>

**Pluto is a ~~dwarf~~ planet.** One word changes with the definition you use. Compare the arguments, check the sources and decide which version you want to see first.

Infinipedia lets you write a different paragraph for an English Wikipedia article. Share the change with its evidence and original wording. Collect versions into an edition that readers can follow across articles. No account is required.

[![Infinipedia comparing Pluto’s opening paragraph. The word “dwarf” is crossed out, and the sidebar shows which groups share each version.](docs/readme/pluto-compare.png)](https://infinipedia.net/#/wiki/Pluto/compare?a=baseline&b=geoscience)

<sub>Text adapted from <a href="https://en.wikipedia.org/w/index.php?oldid=1387738753">Pluto by Wikipedia contributors</a> under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</sub>

## Try the reader

Start with [Pluto](https://infinipedia.net/#/wiki/Pluto) or [run this checkout locally](#run-locally).

1. Switch definitions on the home page. Open **Discover** for 20 questions, including whether Llama 3.1 is open source. Each guide links to two sources and proposes a new opening.
2. Search for a title or paste an English Wikipedia article or revision URL. Try **Tea** for a live article. Pluto, Ceres, Eris and the Shakespeare authorship question open on pinned excerpts first. Choose **Read full Wikipedia article** for the live text.
3. Choose **Write a version**, select a paragraph and supply your wording, reason, source and byline. Preview the difference and sign. The original Wikipedia article stays unchanged.
4. Open the resulting link in a different browser. Inspect the source, signature and original passage. Choose **Build on this version** to send a response that retains both writers’ changes. If a link is too long for a messaging app, download the file and open it in **Library → Open a signed file**.
5. Choose **Watch** on a title. In **Library**, use **Check Wikipedia** to compare changes since your last review. **History** lets you check recent edits, open Talk topics and compare against a year ago.

## Make the reader yours

Open **Contents** to jump to a section. On a wide screen the current section stays highlighted on the left as you read. **Appearance** on the right controls text size, column width and automatic, light or dark colors. Use **Aa** to reopen it after hiding it or on smaller screens.

The globe in the header changes the interface language, including the questions on Discover. Choose from English, Italian, Spanish, French, German, Dutch, Brazilian Portuguese, Japanese, Korean and Simplified Chinese. Wikipedia articles, source material and signed versions keep their original wording. Your preferences stay in this browser.

Sign as a guest, or open **Log in** to use the same [Bitsocial account](docs/accounts.md) as Forum and Seedit. Infinipedia tries Forge RPC first for account creation and login. While the public service is unavailable, **Create account** offers a local key and **Log in** accepts a backup key. Save the backup before clearing site data or signing out. Your library, watchlist and subscriptions stay on this device.

## Publish and follow an edition

In **Library**, choose **Create an edition**. Give it a name and editorial principles, select saved versions and sign the first issue. An issue can include work from different writers, with one signed passage per title, up to 12 articles and subject to the link size limit. Each writer keeps their byline and history.

Readers can follow an issue and set priorities under **Groups**. The first available version in that order wins. New readers start with Wikipedia. A passage only applies to its exact starting version, revision, location and quote. Wikipedia templates can change elsewhere in a live article without breaking a match. If the passage moves or changes, readers can still inspect the saved text. When a new revision arrives, readers can compare revisions and the editor can sign a new version against the updated article.

By default, send another link or file for each issue. For automatic updates, enter a public raw GitHub file address such as `https://raw.githubusercontent.com/owner/repo/main/infinipedia.json` before signing. Download the signed JSON and put it at that address yourself. Replace that file with each new issue. Followers’ browsers check on visits, focus and reconnection, with a ten-minute interval between automatic checks in a tab. **Check for new issue** in Groups requests a manual check. A replacement must continue the saved history under the same key. A change of address needs a new link. The app never uploads an issue.

[Planetary Desk](docs/planetary-desk.md) is a separate signed edition for Pluto, Ceres and Eris, with updates over IPNS. Infinipedia Guides contains unsigned, AI-assisted summaries. The other built-in groups, their proposals and moderation decisions are fictional examples. Older links to signed changes based on those proposals still open.

## What travels with a link

- A share link carries compressed, signed data after the `#`. Anyone with the full link or file can read the text, previous edits, names and sources. Treat it as public. A valid signature confirms which key signed the data. A display name is self-chosen and the reader still needs to evaluate the source.
- Guest keys belong to this browser profile and site. Losing that key can prevent the next issue. A temporary signature is labeled at creation and a one-off issue cannot receive new releases. Keep copies of important links or files.
- Email registration sends the chosen service an encrypted backup of your Bitsocial key. A hosting node can publish your profile and display name. Signed edits and issues can identify the same author across apps through their public key. Infinipedia never posts the articles to Wikipedia or Bitsocial.
- Search suggestions and articles use English Wikipedia. Checking a watchlist sends watched titles to Wikipedia. Confirming the original text may fetch the cited revision. Photos load from Wikimedia, and followed publishers’ update hosts receive requests. There is no product analytics service.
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

To run the tests, install the test browser once with `corepack yarn playwright install chromium --only-shell`, then run `corepack yarn test`. The suite uses fixtures for Wikipedia, publishers and accounts. Also run `corepack yarn lint` and `corepack yarn type-check`. See [testing against a local Forge node](docs/accounts.md#local-integration-check) for the optional account integration test.

## The proposed network

The following sections describe the longer-term design. The reader already supports Bitsocial identities and profile hosting. Article delivery still uses links, files and browser storage. The publishing and payment infrastructure below is proposed.

Infinipedia is a proposal for an encyclopedia on [Bitsocial](https://bitsocial.net/#master-plan-phase-5). Each editorial group would run a community and publish only the articles it changes. Each signed revision would name its parent, so readers could trace a change or fork any version to start a new group. The design depends on public RPCs, `.bso` names and an indexer, with Bitsocial Chain for voting and payments.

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

AI changes that cost. Grokipedia showed that one company with a model can produce millions of articles within months. A small editorial group with an AI writer can now maintain a full version of the encyclopedia and spend its human effort on the articles it actually disagrees about. Infinipedia also does not ask groups to rewrite everything: every group starts from the Wikipedia baseline and only publishes the articles it changes. See [how-it-could-work.md](how-it-could-work.md#the-baseline-and-overlays).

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
| [Product plan](docs/product-plan.md) | Reader and editor milestones, early users and launch criteria |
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
