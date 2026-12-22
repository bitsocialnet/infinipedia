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
  <strong><a href="https://infinipedia.net/">Try the demo</a></strong> ·
  <a href="https://infinipedia.net/#/wiki/Pluto/compare?a=baseline&amp;b=geoscience">Compare Pluto</a> ·
  <a href="how-it-could-work.md">How it could work</a> ·
  <a href="#run-locally">Run locally</a>
</p>

**Pluto is a ~~dwarf~~ planet.** In the demo, two editorial groups drop one word from Wikipedia’s opening sentence. Read why they changed it, compare the definitions and decide which version you want to see first.

[![Infinipedia comparing Pluto’s opening paragraph. The word “dwarf” is crossed out, and the sidebar shows which groups share each version.](docs/readme/pluto-compare.png)](https://infinipedia.net/#/wiki/Pluto/compare?a=baseline&b=geoscience)

<sub>Text adapted from <a href="https://en.wikipedia.org/w/index.php?oldid=1387738753">Pluto by Wikipedia contributors</a> under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</sub>

## Compare versions

1. [Choose your editors](https://infinipedia.net/#/groups). Rank the groups you trust. For each article, you’ll see the version from the highest-ranked group that covers it. Wikipedia is always the fallback.
2. [Read Planetary Desk’s edition](https://infinipedia.net/#/wiki/Pluto?v=planetary). It cites both definitions. Follow the group to have your browser check its signed index for updates over IPNS. See the [publisher guide](docs/planetary-desk.md).
3. [Open Pluto’s history](https://infinipedia.net/#/wiki/Pluto/history?v=geoscience). Find the proposal to restore “dwarf planet” and choose **Start my version from this edit**. Cite a source and share your signed revision in a link. The recipient’s browser verifies it against the original proposal.

**Demo status.** Planetary Desk signs its editions of Pluto, Ceres and Eris. The other groups are examples. Edits you make travel in share links. The demo doesn’t publish them to Bitsocial.

## Run locally

With Node.js and Corepack installed, run these commands from the repository root.

```sh
corepack yarn install
corepack yarn start
```

To run the demo tests, install the test browser once with `corepack yarn playwright install chromium --only-shell`, then run `corepack yarn test`.

## The thesis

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

[GPL-3.0-or-later](LICENSE) for this repository. Encyclopedia content would be CC BY-SA 4.0; see [open-questions.md](open-questions.md#licensing).
