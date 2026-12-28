# A directory of points of view, and discussion

A proposal from 28 December 2026. The [Discussion tab](#discussion) is built. The pass and the voted list are not, and the [decisions](#decisions-to-make) at the end come first.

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

Every article has a **Discussion** tab, like Wikipedia's Talk page. Its posts live in communities, and the tab collects the ones about this article. [How it works](groups.md#discussion)

We looked at two other places for them.

| Option | Problem |
| --- | --- |
| One community per article | Each needs a computer that stays online and someone to moderate it. There are millions of articles. |
| One directory per article, like a forum section | Almost all of them would be empty, and each needs votes to work. |

This is close to a forum. The communities are the sections, and the article is a label on each thread.

Today every new discussion goes to one general community that we run. The next step is to let a writer choose where to post, once a community run by someone else takes discussions too.

## Order

1. Discussion tab with one general community. **Done.**
2. A second and third community run by people who aren't us. A list of one is not a list.
3. The list and the pass, after 5chan Pass and Seedit Gold have shown that the votes hold up in public.
4. *Open the most voted point of view first*, as a setting.

The direct connections in **Settings → Network** came first because votes travel over them.

## Decisions to make

| Decision | Recommendation |
| --- | --- |
| Vote on communities, or on every article? | Communities, in one list |
| Does the winner replace Wikipedia for newcomers? | No. Offer it as a setting. |
| How many communities can one pass back? | Three to start with |
