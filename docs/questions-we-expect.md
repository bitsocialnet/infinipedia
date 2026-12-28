# Hard questions, and our answers

These are the questions we expect in public, with the honest answer today. A weak answer stays marked weak until something real changes. Don't argue past it.

| Question | Answer today |
| --- | --- |
| [Isn't this AI slop?](#isnt-this-ai-slop) | Partial |
| [Who is using it?](#who-is-using-it) | Weak |
| [What is decentralized here?](#what-is-decentralized-here) | Good |
| [Doesn't this just move the moderation problem?](#doesnt-this-just-move-the-moderation-problem) | Partial |
| [Doesn't it give falsehoods equal weight?](#doesnt-it-give-falsehoods-equal-weight) | Good |
| [Why not just edit Wikipedia?](#why-not-just-edit-wikipedia) | Good for definitions, weak for plain errors |
| [Won't everyone read what they already believe?](#wont-everyone-read-what-they-already-believe) | Partial |
| [How is it different from Wikifreedia or Ibis?](#how-is-it-different-from-wikifreedia-or-ibis) | Good |
| [What stops fake accounts?](#what-stops-fake-accounts) | Good |
| [What about illegal or harmful content?](#what-about-illegal-or-harmful-content) | Partial |
| [Why does it need a protocol at all?](#why-does-it-need-a-protocol-at-all) | Good |
| [What happens if you disappear?](#what-happens-if-you-disappear) | Good |
| [How does it make money?](#how-does-it-make-money) | Partial |

## Isn't this AI slop?

**Partial.** The question pages were drafted with AI and each one says so. A script confirms that every quoted phrase is in the page it links to, and the link jumps to the phrase. No named person has reviewed the claims yet, and the pages say that too.

It becomes a good answer when a person has checked the ten model pages and their name is on them. [Review checklist](question-pages.md#review-a-page)

Don't say "the AI is accurate" or "the sources are verified". Say what the script does and what it cannot do.

## Who is using it?

**Weak.** Nobody independent, as far as we know. One community is open, [Open-source AI](groups.md#the-first-one), and we run it. We have no analytics, so we can't count readers either. Say so in the first sentence. A good answer needs an editor who isn't us.

## What is decentralized here?

**Good.** Each community runs on its owner's computer and is identified by its key. We cannot edit it, hide it from its readers or delete it. An edit is signed by its writer and opens from a link or a file, without our server. Its records reach a reader straight from other computers, and the settings show which ones.

What is still central, and we should say it first: the article text comes from Wikipedia's servers, the site is served from one host, and a short list of services tells the browser which computers have a community. The code is open and a copy can be hosted anywhere.

## Doesn't this just move the moderation problem?

**Partial.** It moves it to people you picked, and you can leave without losing the articles. A community's queue is public, so everyone can see what it left waiting. That is a real difference, but there is no busy community yet to prove it works under pressure. [Ibis met the same objection](https://news.ycombinator.com/item?id=41964210).

## Doesn't it give falsehoods equal weight?

**Good.** Two points of view side by side don't have equal support, and our own pages have to say where opinion leans. The Shakespeare page says the consensus is that Shakespeare wrote Shakespeare. New readers get Wikipedia, not a vote. Nothing is promoted because someone published it. [Editorial rules](https://infinipedia.net/about/#rules)

Someone can still choose a community that is wrong. We won't stop them, and we won't recommend it.

## Why not just edit Wikipedia?

**Good for definitions.** If the text is simply wrong, edit Wikipedia. More people will see it. Infinipedia is for the case where two informed people would each revert the other: what counts as a planet, whether a license is open. Wikipedia has to pick one opening sentence.

**Weak for plain errors.** Don't pretend otherwise.

## Won't everyone read what they already believe?

**Partial.** They may. The button beside the title always says that other points of view exist, and one click shows the difference, which a search result does not. We don't know yet whether people click.

## How is it different from Wikifreedia or Ibis?

**Good.** [Wikifreedia](https://wikifreedia.xyz) also has competing articles, with votes, on Nostr. [Ibis](https://github.com/Nutomic/ibis) is a federated wiki. Both start mostly empty. Infinipedia starts from every English Wikipedia article and stores only the paragraphs someone changed, so a community of three people is useful on its first day. It also compares word by word.

Be generous here. They got there earlier.

## What stops fake accounts?

**Good.** There is no number to fake. A community reaches your articles only if you add it, and only with edits its editors approved. Ten thousand accounts nobody chose change no article for anyone. A community sets its own check for suggestions and replies. The exception is the Discussion tab, where anyone can post after answering a sum. A flood there would be ours to clean up. [How ranking will work](trust-and-discovery.md)

## What about illegal or harmful content?

**Partial.** A community's owner is responsible for what it publishes. We link only to our own, so nothing else appears unless a reader pastes its address. We run the general discussion community, so what people post there is ours to moderate, and posts appear before anyone reads them. The people who run gateways can refuse to serve a record, and a reader can choose other gateways. Nobody can delete a record from every computer that has it. We have no blocklist yet, and we need one before we ship a directory.

## Why does it need a protocol at all?

**Good.** Because a community should survive us. If communities were rows in our database, we would be the one party that settles every dispute, which is the thing we're trying not to be. No blockchain is involved in reading, writing or communities.

## What happens if you disappear?

**Good.** Links and files keep opening in any copy of the app. Communities keep running on their owners' computers. The code is GPL and the text is CC BY-SA.

## How does it make money?

**Partial.** It doesn't. Bitsocial Forge plans to sell hosting and services for Bitsocial apps, and Infinipedia would list it as one provider among others. Reading stays free and works without it.

## The post

**Title:** Show HN: Infinipedia – Wikipedia with more than one point of view

**Link:** the AI model comparison, `/q/open-source-ai/`. It makes sense in ten seconds. The home page doesn't.

**First comment, to rewrite in your own words that day:**

> Is Llama open source? Meta says open. The license limits very large companies. The Open Source Initiative asks for the training code and information about the data as well. Wikipedia has to choose one sentence. I wanted to switch between the points of view, and see the words each side relies on.
>
> Infinipedia opens any English Wikipedia article. Where people disagree, a button beside the title switches the point of view, the way Wikipedia switches languages. You can rewrite a paragraph, cite a source and send it as a link, without an account. A community can run its own queue of suggestions on its own machine, and you choose which point of view opens first.
>
> What isn't there yet: [say who uses it, honestly]. The text comes from Wikipedia's servers. The questions were drafted with AI, and [name] checked the model pages.
>
> I'd most like to know which row of that table you think is wrong.

**Before posting**

- [ ] Every claim on the ten model pages read by a person, and their name on the pages.
- [ ] `corepack yarn check:sources` run that morning with nothing missing.
- [ ] Open-source AI has an editor who isn't us.
- [ ] The link tested in a private window on a phone.
- [ ] Six free hours to answer comments. Fix factual errors within minutes and say thank you.
