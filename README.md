<h1 align="center">
  <a href="https://infinipedia.net/">
    <picture>
      <source media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/infinipedia.svg#write">
      <img src="docs/readme/infinipedia.svg" alt="Infinipedia" width="100%">
    </picture>
  </a>
</h1>

<p align="center"><em>The free encyclopedia with infinite points of view.</em></p>

<p align="center">
  <strong><a href="https://infinipedia.net/">Open Infinipedia</a></strong> ·
  <a href="https://infinipedia.net/q/open-source-ai/">Which AI models are open source?</a> ·
  <a href="docs/groups.md">Start a community</a> ·
  <a href="docs/roadmap.md">Roadmap</a> ·
  <a href="#run-locally">Run locally</a>
</p>

**Pluto is a ~~dwarf~~ planet.** It depends on who you ask. Wikipedia has to pick one answer. Infinipedia lets you switch between them.

It opens any English Wikipedia article. Where people disagree, a button beside the title changes the point of view, the way Wikipedia changes the language. Only the text that differs is highlighted, with its sources. You can add your own. No account needed.

[![Pluto on Infinipedia. The points of view menu beside the title offers Wikipedia, a planet and both sides.](docs/readme/points-of-view.png)](https://infinipedia.net/#/wiki/Pluto?v=planetary)

## Try it

1. Open [Pluto as a planet](https://infinipedia.net/#/wiki/Pluto?v=planetary) and use the button beside the title to go back to Wikipedia. **Compare** puts both side by side.
2. Look at [Which AI models are open source?](https://infinipedia.net/q/open-source-ai/) and switch between the three definitions. **Browse** has 20 more questions. These pages work without JavaScript.
3. Search for an article, or paste an English Wikipedia address. Choose **Edit**, pick a paragraph, change it and cite a source. You get a link to send. Wikipedia doesn't change.
4. Open the link in a different browser. It shows what changed, who wrote it, the source and the original text. **Edit this further** builds on it and keeps both names.
5. Press the bookmark on an article. **Saved** can then tell you what Wikipedia changed since you last read it.

The settings button at the top changes the text size, width, colors and menu language. **All settings** adds your account and how communities reach you. There are ten languages. Articles stay in English.

## Points of view

| Where one comes from | What it is |
| --- | --- |
| Wikipedia | The article as it is on Wikipedia. It opens first until you choose otherwise. |
| Infinipedia | Openings for 20 disputed articles: one per side, and one that explains both. Written with AI and labelled. A script [finds each quoted phrase in its source](docs/question-pages.md). No person has reviewed them yet. |
| [Planetary Desk](docs/planetary-desk.md) | Pluto, Ceres and Eris as planets. Also ours, also written with AI. |
| A community | Edits its editors approved. Anyone can suggest one, and the queue is public. |
| A person | An edit someone sent you, or a collection of up to 12 they published. |

Choose which one opens first under **Points of view** at the bottom of any page. The others wait in the menu of the articles they cover.

A changed paragraph stays in place for as long as the paragraph it replaced stands on Wikipedia, word for word. After that, the menu marks it as written for an earlier text.

## Communities

A community is a [Bitsocial](https://bitsocial.net) community that runs on its owner's computer. Nobody else can change it, including us. The first is [Open-source AI](https://infinipedia.net/#/group/12D3KooWJzVnrZWMcRN9zKF38no7g25V4J9jKtMWBEUYqaxKq5eZ), which we run. [Start your own](docs/groups.md) with one settings file.

Communities load over direct connections between computers, with web services as a backup. You can see the connections and replace the services in **Settings**. There is no directory of communities yet.

## Collections

In **Saved**, choose **Publish your edits as a collection**. Give it a name and say what your point of view is. You get a link or a file. Each writer keeps their name.

To send updates automatically, put the file at a public raw GitHub address, such as `https://raw.githubusercontent.com/owner/repo/main/infinipedia.json`, and enter that address before you publish. Replace the file each time. Readers' browsers check it at most every ten minutes. The app never uploads anything for you.

## What travels with a link

- An edit's link carries the whole edit after the `#`, compressed and signed. Anyone with the link can read the text, earlier edits, names and sources. A signature proves which account made it. A name is self-chosen, and the source still needs reading.
- Without an account, edits are signed with a key kept in this browser. **Create account** makes one you can back up and use in other Bitsocial apps. Posting to a community needs it. Email sign-up is built and hidden until a public service exists. [More about accounts](docs/accounts.md)
- Nothing is ever posted to Wikipedia. An edit goes to a community only when you suggest it there, and that post is public and permanent.
- Articles, search suggestions and pictures come from Wikipedia and Wikimedia. Checking saved articles sends their titles to Wikipedia. Opening a community contacts the [network services](docs/providers.md). There is no analytics.
- The reader shows text, headings, links, references, tables, formulas and selected pictures. Complex templates can look different from Wikipedia.
- A link holds up to 12 edits of one paragraph. Some apps shorten long links, so an edit can also be downloaded as a file. Neither contains a private key.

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

To run the tests, install the test browser once with `corepack yarn playwright install chromium --only-shell`, then run `corepack yarn test`. The suite uses fixtures for Wikipedia, publishers and accounts. Also run `corepack yarn lint` and `corepack yarn type-check`. Two optional tests need local services: [communities](docs/groups.md#test-it) and [accounts](docs/accounts.md#local-integration-check).

## The proposed network

Communities, suggestions, approval and discussion work today on [Bitsocial](https://bitsocial.net/#master-plan-phase-5). The rest of this section is the longer-term design: a baseline that doesn’t depend on Wikipedia’s servers, `.bso` names, search across every community, and Bitsocial Chain for voting and payments. The [roadmap](docs/roadmap.md) says what comes first.

Wikipedia's text is already impossible to delete. It is licensed CC BY-SA 4.0, published as public dumps, copied offline by Kiwix and has been mirrored on IPFS. What is centralized is the editorial process: one community of editors and admins settles contested articles, decides which sources count as reliable and publishes one version of each title.

Grokipedia centralizes that process further. Its articles are written by one company's AI model, and its content is licensed under the xAI Community License, which xAI can revoke.

Neither problem is solved by hosting the same single version somewhere harder to take down. Infinipedia allows more than one point of view instead:

| | Wikipedia | Grokipedia | Infinipedia |
| --- | --- | --- | --- |
| Who writes | Volunteer editors | Grok, xAI's model | Independent communities and people, with or without AI |
| Who settles contested articles | Wikipedia's editors and admins | xAI | Nobody. Each community keeps its own point of view and the reader picks |
| Points of view per article | One | One | One per community that edits it, plus Wikipedia's |
| Content license | CC BY-SA 4.0 | xAI Community License; some pages CC BY-SA 4.0 | CC BY-SA 4.0, inherited from Wikipedia |
| Hosting | Wikimedia Foundation servers | xAI servers | IPFS and each community's own computer |
| Can one party stop editing | Yes | Yes | No |

The goal is not an unbiased encyclopedia. Every editor has views. The goal is that they are visible: on a contested article, the reader sees that people disagree, sees exactly where, and decides whom to trust.

## Why now

Earlier attempts at a plural or decentralized encyclopedia, such as Citizendium and Larry Sanger's [Encyclosphere](https://encyclosphere.org/), ran into the same wall: maintaining millions of articles takes thousands of editors, and the editors stayed on Wikipedia.

AI changes that cost. Grokipedia showed that one company with a model can produce millions of articles within months. A small community with an AI writer can now look after far more articles than it could by hand. The limit becomes how many drafts its people can check, so [people approve every one](docs/ai-editions.md). Nobody has to rewrite everything either: every community starts from Wikipedia and only publishes what it changes. See [how-it-could-work.md](how-it-could-work.md#the-baseline-and-overlays).

## What it is not

- **Not a mirror.** Mirroring Wikipedia on IPFS was done years ago. It shows that hosting is easy and that a mirror nobody updates goes stale.
- **Not one community per article.** Every Bitsocial community needs an always-online node. Millions of articles would mean millions of always-online keys, which in practice means one operator. A community is a set of editors, so the number grows with editors, not articles.
- **Not a Grokipedia mirror.** Grokipedia content is not imported. Its license is revocable and there is no official dump.

## Why IPFS, not a blockchain

A blockchain exists to make everyone agree on one shared state. Infinipedia is designed so nobody has to agree: each community keeps its own point of view and readers choose. Putting articles on a chain would bring back one official version decided by validators or token holders, charge a fee for every edit, and make every node store millions of articles.

The content doesn't need a chain:

- Revisions are content-addressed and signed, so tampering is detectable.
- Each revision names its parent, so history is verifiable.
- Each community's record sits behind its key, so only its owner can update it.
- Anyone can host any of it.

[Bitsocial Chain](https://chain.bitsocial.net) fits the parts that need global agreement or scarcity:

- `.bso` names for communities.
- Holder-gated voting to rank communities without votes from fake accounts.
- Tips and bounties for editors.
- Optionally, anchoring each community's index CID on the chain, so it can't show different readers different versions or backdate its history.

Articles live on IPFS; only small global facts go on the chain. That is the same split Bitsocial uses for social media.

## Documents

| Document | Contents |
| --- | --- |
| [Strategy](docs/strategy.md) | Honest verdict, the first topic, the first 100 people and what would change our mind |
| [Design](docs/design.md) | Why it says "points of view", the words we use and the rules for a screen |
| [Roadmap](docs/roadmap.md) | What works, what blocks a launch, next steps and what waits |
| [Questions we expect](docs/questions-we-expect.md) | The hardest questions, honest answers and the launch post |
| [Communities](docs/groups.md) | Start one, its settings, limits and how it is built |
| [Trust and discovery](docs/trust-and-discovery.md) | Endorsements and ranking that fake accounts can’t raise |
| [Directory and discussion](docs/directory-and-discussion.md) | A proposal for the Infinipedia Pass and voting, and why discussion lives in communities |
| [AI-assisted points of view](docs/ai-editions.md) | Labels, source checks and drafts that people approve |
| [Providers](docs/providers.md) | Replaceable services, and the rules for adding one |
| [Question pages](docs/question-pages.md) | Update, check and review the pages under `/q/` |
| [Product plan](docs/product-plan.md) | Reader and editor milestones |
| [First reader and writer pilot](docs/reader-pilot.md) | Example audiences, five-minute exercise and follow-up decisions |
| [Bitsocial accounts](docs/accounts.md) | Sign up, back up an account, configure Forge and verify local profile hosting |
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
