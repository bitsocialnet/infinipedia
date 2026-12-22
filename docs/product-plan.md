# Infinipedia product plan

**Can someone send a better answer to a question by sharing their version of a Wikipedia passage?** Start there. Give that writer a reason to publish a second time and their readers a reason to follow them across articles. Eventually a community can maintain its own encyclopedia by editing only the passages it cares about.

The [design sketch](../how-it-could-work.md) describes possible infrastructure. This plan describes what a reader or writer should be able to do and how we'll learn whether it matters. These are bets to test. The [README](../README.md) describes what actually ships.

## First review checkpoint

| Area | Available in the reader | What still needs evidence |
| --- | --- | --- |
| Reading and writing | English Wikipedia search, links, article context, change preview, signed versions, replies, local library, links and files | Can someone explain and send a useful change on their own phone? |
| Reading comfort | A section outline that tracks reading position, saved appearance choices and ten interface languages | Can people find a passage on a long article and read it comfortably? Review the translations with native speakers. |
| Identity | Guest signatures, [Bitsocial keys](accounts.md), backup and restore, Forge login and author profile hosting tested with a local service | Verify public service discovery, email delivery, challenges and recovery on a second device before promoting public login. Can writers distinguish the identity from their local library? |
| Discovery | Interactive Pluto example, 20 AI-assisted questions with two sources each, filters, related topics, followable openings | Editorial review, source quality and whether readers choose another question |
| Editions | One publisher per saved key, signed issues, contributor credit, following, priority, optional public file updates | Independent publisher onboarding, real publishing cadence and reliability outside the test setup |
| Return visits | Recent edits, Talk topics, comparison with a year ago, exact revision comparisons and a manual watchlist | Do writers return to review changes? Which updates justify a notification? |
| Audience | [Pilot script and public examples](reader-pilot.md) | Recruitment, real sends and independent retention are still untested |

**Next decision.** Review the five-minute path below and run the first five sessions before adding more guides, multi-editor moderation or network infrastructure. Keep the results of observed sessions separate from browser tests.

## First audience

| Who | What they want | What we'd look for |
| --- | --- | --- |
| Writers and domain experts | Show a correction, qualification or alternative framing alongside the exact text they read | They send the link in a real discussion and publish a second version unprompted |
| Curious readers | Understand a disagreement quickly and check the underlying evidence | They open a second topic, consult sources and return for updates |
| Existing communities | Maintain a shared reference without copying and updating millions of articles | Several people contribute and the editor accepts changes over time |

Start with writers. An individual with a good source can make something useful for an existing audience before anyone else joins. A newsletter about free software, for example, could maintain a few dozen entries about software licenses, AI models and technology history. Readers would still get Wikipedia everywhere else.

## Build in this order

### 1. Let anyone make and share a version

- Find a title or paste an English Wikipedia link. Pick a paragraph from the article, change the wording, give a reason and cite a source. Preview the exact change before signing. No account required.
- Make the shared link useful in a fresh browser. Show the claim, source, change, author and exact starting revision. Preserve the original comparison if Wikipedia moves on. Enable the recipient to build on it.
- Tell readers exactly what a signature verifies. Distinguish a signed name from a verified person and a citation from proof of a claim. Keep signed links compatible. Make saving and retrieving one's work easy.
- Test with a real article outside the examples and a second browser. Include network failure, stale revisions and modified links.

### 2. Make reading and comparing worthwhile

- Preserve Wikipedia navigation, sources, images with attribution, tables, article context and section links. Keep pinned excerpts clearly labeled and give readers a route to the full article.
- Keep Infinipedia's ivory paper, ink, lapis and type. Put the disputed claim, explanation and evidence before detailed controls on a phone. Let readers inspect every word that changed.
- Remove fictional groups from the default reading order. Make examples unmistakable. Prefer actual editorial work and show who is responsible, including AI assistance.
- Make shared comparisons legible on phones and easy to pass on. Explore rich link previews for publicly hosted versions. Keep edits carried only in link fragments private from the hosting server.
- Check delivery before relying on subscriptions. The public Planetary Desk gateway returned HTTP 429 during a first-use test. Keep the last verified edition readable when updates fail.

### 3. Build Discover

Start with **20 carefully sourced questions** across several subjects. Use Pluto as a familiar introduction. Try a technical question such as whether Llama 3.1 is open source, where [Meta](https://about.fb.com/news/2024/07/open-source-ai-is-the-path-forward/) and the [Open Source Initiative](https://opensource.org/blog/metas-llama-license-is-still-not-open-source) make different claims. Other leads to investigate include the evidence for Bitcoin's authorship, living standards during industrialization and the causes of Rome's decline.

For each entry, identify the common ground, the precise disagreement, what accounts for it, who holds each position and how to check the sources. Distinguish facts, definitions, priorities, unsettled evidence and fringe claims. Do not manufacture two equal sides or imply a cited organization contributed an edition.

Let people browse by subject, pick a random question, follow related questions and return to the article. Add recent changes and emerging debates when there's enough activity. Expand to **50–100** only if readers keep exploring and the editorial quality holds.

### 4. Let writers create editions

Make an edition as easy to start as a blog. Give it a stable identity, editorial principles, bylines, a list of articles and signed history. Let readers follow, reorder and unfollow editions. The highest-ranked available version wins, with Wikipedia as fallback. Readers can always inspect alternatives.

Start with a single publisher. Then add collaborators, proposals, moderation, adoption of other writers' work with credit and a way to take a rejected edit elsewhere. Test with an independent publisher who has no repository access. Other candidates include a science desk, an economics school, a plain-language edition for students, a Bitcoin community and historians working from different national perspectives.

### 5. Recruit editors and test demand

Use the [pilot script](reader-pilot.md) to start with a small group, record where people need help and decide which assumption to test next.

With permission for outreach, find 10–20 people who have already published a specific, sourced criticism of Wikipedia. Offer to help them put that example into Infinipedia. Watch someone try it unaided, then help if needed. Ask where they would normally publish the correction and whether they'd actually send this link. Follow up after a week. Record why they did or didn't return.

Track separate cohorts of independent readers and writers. For each, record the denominator and observation window. Exclude ourselves and test traffic.

| Question | Early measure |
| --- | --- |
| Did someone explore? | Share of first-time readers who open a second distinct disagreement in the same visit |
| Did someone publish? | Writers who finish a version, then actually send it to another reader |
| Did sharing help? | Recipients who inspect a source, follow an editor or build on the version |
| Did it stick? | Writers who publish again unprompted within 30 days and readers who return in the following week |

Use observed sessions and consented follow-ups first. A copied link isn't evidence of a recipient. Avoid collecting private reading histories, search terms, draft text, signing material or full share URLs. Traffic alone cannot establish product–market fit.

### 6. Surface existing disputes

Find meaningful historical edits, reversions, unresolved Talk discussions and differences across language editions. Link to the exact original material. Label routine corrections, vandalism and translation artifacts accurately. Test automated summaries against hand-reviewed cases before exposing them widely. A revert alone is weak evidence of disagreement.

### 7. Give people reasons to return

Build a feed from followed editions, watchlists and alerts when Wikipedia changes a passage an editor maintains. Help them compare and update without losing their work. Try a weekly digest and a browser extension that surfaces alternative versions while people read Wikipedia. Test each against repeat use.

## Review and launch

Review the connected experience before expanding the platform. A new visitor should be able to do this in five minutes on a phone or laptop.

1. Discover a disagreement and explain the difference.
2. Check the evidence for each interpretation.
3. Find an article they care about.
4. Change a passage and cite a source.
5. Send the result to someone who can inspect it and build on it.

Keep that first share possible as a guest. For a returning editor, try a second device. Can they recover their Bitsocial address, open a saved issue and understand which material they still need from the original device? Test with a disposable identity and keep backup keys out of session notes.

Before a broad launch, aim for several independent editors maintaining editions and evidence of repeat use. Test direct links, graceful failure, mobile layout, licensing and attribution, and make the current limits explicit. Tommaso will decide when to post on Hacker News.

> Show HN: Infinipedia – Fork any Wikipedia article and follow the editors you trust

Use that framing once both actions work for independent publishers. Keep sharded Wikipedia imports, token voting, payments, bounties and broad protocol work behind demonstrated needs. Keep versions portable, verifiable and independent of a single host throughout.
