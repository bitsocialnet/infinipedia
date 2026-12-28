# Open Questions

Design decisions not yet made, followed by [the ones we have settled](#settled).

## Who Edits First

The hardest question is not technical. Earlier plural encyclopedias failed because editors stayed on Wikipedia.

- Who are the first three editorial groups, and why would they edit here instead of on Wikipedia?
- Can an AI-run group produce a version good enough that people read it, with a few humans reviewing?

## Choosing Between Versions

- How does a reader pick default groups without votes that fake accounts can inflate?
- Should clients ship curated default group lists, like default community lists? Who curates them?
- How should the client show agreement, for example "5 of the 7 groups you follow have the same version"?

- Votes, a pass and discussion: [five decisions with recommendations](docs/directory-and-discussion.md#decisions-to-make).

## Illegal and Harmful Content

- What moderation do clients apply by default: blocklists, hidden groups, warnings?
- How are articles about living people handled, where defamation risk is highest?
- What should public RPC and gateway operators be able to refuse to serve, and how is that shown to readers?

## Article Format

- Wikitext matches the dump but depends on thousands of templates. HTML is easy to render but hard to edit and diff. Markdown is easy to edit but loses tables, infoboxes and references.
- How are links between articles resolved when a title differs between groups?
- Text only at first? Images on Wikimedia Commons each carry their own license.

## Scale

- How big is a sharded index for a group with a few hundred changed articles, and for the baseline with millions?
- How often can a group publish a new index, and what does each update cost?

## The Baseline

- Who runs the import, how often, and how do others verify it matches the official dump?
- When the baseline changes an article a group has overlaid, how does the group see that and decide whether to merge?

## AI-Run Groups

- How does a group show that its editors read the source before approving?
- What should happen to a group's label when most approvals take a few seconds?

## Bitsocial Chain

- Should groups anchor their index CIDs on the chain, how often, and who pays for it?
- Should clients warn when a group's index doesn't match its latest anchor?
- Who funds editor bounties, and who decides when a bounty is earned?

## Licensing

- Content imported from Wikipedia must stay CC BY-SA 4.0. Should original articles be required to use the same license so versions can always be merged?
- How is attribution to Wikipedia shown in the client?

## Search

- Indexers, prebuilt shards on IPFS, or both?
- Can a phone search the baseline offline with downloaded shards?

## Settled

| Question | Decision, December 2026 |
| --- | --- |
| Which topic first? | [Which AI models are open source](docs/strategy.md#the-wedge). Pluto stays as the demo. |
| Do we need BSIP-19 directories or mintpass now? | [Not before there are communities to list](docs/trust-and-discovery.md#do-we-need-bsip-19-directories-and-mintpass). |
| Do long articles fit in one revision? | No. pkc-js refuses a publication over 40 KB, so a post carries the changed paragraph. |
| What does a suggestion look like? | [An ordinary post](docs/groups.md) that links to a signed edit. No new publication type. |
| What do we call a version? | [A point of view](docs/design.md#words). People know what that means. |
| Must a writer declare AI? | Yes, for every edit. It is [their signed statement](docs/ai-editions.md#labels-work-now), and we can't verify it. |
| When does an edit stop applying? | When the paragraph it replaced changes on Wikipedia. |
