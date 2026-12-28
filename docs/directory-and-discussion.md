# A directory of points of view, and discussion

A proposal from 28 December 2026. Nothing here is built. The [decisions](#decisions-to-make) at the end come first.

## The idea

Anyone can add a point of view, and there can be endlessly many. People who hold an **Infinipedia Pass** vote on them. The menu beside an article's title shows the top three, and the rest are one click away.

The pass would work like 5chan Pass and Seedit Gold: you buy it once for a period, and it makes each vote cost something. "Pass" says what it does. "Gold" is a Reddit joke that belongs to Seedit.

| Free for everyone | Needs a pass |
| --- | --- |
| Read, compare, share | Put a community on the public list |
| Write a point of view and send its link | Vote for a community |
| Start a community, suggest edits, discuss | |

Putting a community on the list needs a pass because it is itself a vote.

## Vote on communities, not on each article

The first version of this idea was a vote on every article. We would change that, for three reasons.

1. **Votes name communities.** A [BSIP-18](https://github.com/bitsocialnet/BSIPs/blob/master/BSIPS/bsip-18.md) ballot can only hold a community's address, not one edit.
2. **One vote would win almost everywhere.** English Wikipedia has millions of articles. With a few hundred passes, most articles would get no votes, and one buyer could take any of the others.
3. **Votes need company.** They expire after about 30 days, and other computers have to keep them until then. That works for one busy list. It doesn't for millions of quiet ones.

So there is **one list of communities**. Each pass can back a few of them. For an article, the app walks down the list and shows the first three communities that have a point of view on it. A vote for a good space community then counts on Pluto, Ceres and every other article it covers. Split the list by subject once it is too long to compare.

This needs no search service at first. A browser opens a community in about a second, so it can check the top of the list itself. Past a few dozen communities it needs an [index](providers.md).

## Wikipedia stays the first thing people read

The other half of the idea was that the winner replaces Wikipedia as the text an article opens with. We recommend against that as the default.

- **It lets money choose the facts.** A company could buy passes and rewrite its own article for every newcomer. That would be the first comment on Hacker News, and it would be right.
- **It breaks the promise on the home page.** People came for more than one point of view, not for a new single one.
- **Some mistakes hurt people.** Articles about medicine and living people can't open with whatever got the most votes this month.

Instead, the top three sit one click away on every article they cover, and **Settings** gets a choice: *Open the most voted point of view first*. Anyone who wants that gets it, and nobody gets it without asking.

This keeps the rule in [Trust and discovery](trust-and-discovery.md#the-rule). A vote orders a public list for people who have chosen nobody yet. It never outranks the communities a reader added.

## Discussion

Every article should have a **Discussion** tab, like Wikipedia's Talk page. The question is where its posts live.

| Option | Problem |
| --- | --- |
| One community per article | Each needs a computer that stays online and someone to moderate it. There are millions of articles. |
| One directory per article, like a forum section | Almost all of them would be empty, and each needs votes to work. |
| **Posts live in communities, and the tab collects them** | A small community gets few posts at first. |

We recommend the last one. The tab shows every post about this article from the communities you added and the ones at the top of the list. When you write, you choose which of them to post in, and that community's rules apply. No one moderates discussion for the whole site.

This is close to the forum idea. The communities are the sections, and the article is a label on each thread.

### The smallest first version

- One general community for discussion, run by us until others exist. Open-source AI takes posts about its own articles.
- A post links to its article. That link is how the tab finds it.
- The tab shows a number only when there is something to read.
- Replies already work. They are the ones under each suggested edit today.

It needs no pass, no votes and no service, so it can ship first.

## Order

1. Discussion tab with one general community.
2. A second and third community run by people who aren't us. A list of one is not a list.
3. The list and the pass, after 5chan Pass and Seedit Gold have shown that the votes hold up in public.
4. *Open the most voted point of view first*, as a setting.

The direct connections in **Settings → Network** came first because votes travel over them.

## Decisions to make

| Decision | Recommendation |
| --- | --- |
| Vote on communities, or on every article? | Communities, in one list |
| Does the winner replace Wikipedia for newcomers? | No. Offer it as a setting. |
| Where does discussion live? | In communities, collected on the article |
| Do we run a general discussion community? | Yes, until someone else runs a better one |
| How many communities can one pass back? | Three to start with |
