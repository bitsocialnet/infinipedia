# Strategy

Written on 28 December 2026 after using the live site as a new visitor, reading the code and testing real groups. It records what we think, why, and what would change our mind. [Roadmap](roadmap.md) turns it into steps.

## The verdict

Infinipedia is a good Wikipedia reader with a real idea behind it. Before this review nobody had a reason to share it or to come back, and that matters more than any missing feature.

- **What is strong.** Plain reading holds up against Wikipedia. The word-by-word comparison is something Wikipedia cannot offer. Editing works without an account.
- **What was weak.** Every shared link had the same generic preview. Most groups were fictional. "Create account" always failed on the live site. No independent editor had published anything.
- **What was hard to understand.** The first redesign still talked about versions, groups and following editors. Someone who only knows Wikipedia doesn't think in those words. Since the same day the site says **points of view**. [Design](design.md)
- **What is still weak.** There are no independent editors. No person has checked the questions we wrote. Nobody outside the project has been watched using it.

## Where the first thinking was wrong

| Belief | What we think now |
| --- | --- |
| The biggest gap is that it isn't a network | Real, but second. A network of empty communities helps nobody. The first gap was a page worth sending to someone. |
| Launch as the ultimate encyclopedia | That is the goal, not the claim. A claim that large invites the one question we cannot answer: who is using it? |
| AI lets a small group maintain thousands of articles | It does, and Grokipedia already took that road. It claims more than six million articles, and [Lawfare reported](https://www.lawfaremedia.org/article/grokipedia-stopped-reviewing-edits-in-april.-it-didn-t-tell-anyone) that it stopped reviewing suggested edits. We cannot win on volume. We can win on sources a reader can check. |
| Sign-up blocks the release | A sign-up button that fails blocks it. Reading and editing need no account, so email sign-up can wait for a public service. |
| We need directories and mintpass to rank communities | Not until independent communities compete for the same topic. See [trust and discovery](trust-and-discovery.md). |

## The wedge

**"Which AI models are open source, and according to whom?"**

Someone asks this every time a model is released, and the answer depends on the definition. The maker says one thing, the license says another and the [Open Source AI Definition](https://opensource.org/ai/open-source-ai-definition) asks for more than either. That is exactly what Infinipedia shows and Wikipedia flattens into one sentence.

Why this one:

- **The disagreement is real and short.** A license is a document anyone can read. A claim can be checked in a minute.
- **It keeps changing.** New models give people a reason to return, which Pluto does not.
- **The audience is where we launch.** Hacker News readers argue about this already.
- **The harm is low.** A mistake about a license is embarrassing. A mistake about a living person is worse.

What is weak about it: the subject is narrow, it could look like an opinion blog, and it goes stale unless someone maintains it. If nobody but us edits it within a month of launch, the wedge failed.

Pluto stays on the home page. It explains the idea in one word. It doesn't bring anyone back.

Avoid at launch: elections, wars, living people and medicine. Each needs reviewers we don't have.

## The first 100 people

They come back every week because a page they care about changed, or because someone answered them.

| Who | Why they would return | About how many |
| --- | --- | --- |
| Developers choosing a model for a product | A new model or license changes what they may ship | 40 |
| Open-source maintainers and licensing specialists | They already correct this in comment threads and want one link to send | 25 |
| Technology journalists and newsletter writers | They need a source they can cite before a deadline | 15 |
| People who publish corrections of Wikipedia | They want their correction next to the text, with their name on it | 10 |
| Editors of the first two or three communities | They have a queue to look after | 10 |

The numbers are a target mix, not a forecast. [The pilot script](reader-pilot.md) has names of public examples and what to ask.

## Why someone would share this instead of Wikipedia

Because the link answers the argument they are in. The preview shows the question and both answers, so it works even if nobody clicks. The page then shows where each side's words are. A Wikipedia link says "read this article". Ours should say "this is where you two disagree".

This is why question pages have real addresses such as `/q/llama-4/`. Anything after a `#` never reaches the server, so those links cannot have a preview of their own.

## Position against the alternatives

| | What it does better | What we do better |
| --- | --- | --- |
| Wikipedia | Coverage, thousands of editors, trust | Shows the other points of view and lets a reader switch |
| Grokipedia | Volume | No single company or model decides, and every edit names a writer and a source |
| [Wikifreedia](https://wikifreedia.xyz) | Competing articles on Nostr, with votes, today | Starts from the live Wikipedia text and shows the exact words that differ |
| [Ibis](https://github.com/Nutomic/ibis) | A federated wiki anyone can host | One reader across every community, so no server is the main one |

## What would change our mind

- Two of the first five writers cannot finish an edit alone. Fix that before anything else.
- Nobody sends a second edit without being asked. The editing idea is wrong, and the question pages may be the product.
- People share the question pages and ignore editing. Follow them. Build more pages with reviewers.
- Communities form around something other than AI models. Drop our wedge and take theirs.
