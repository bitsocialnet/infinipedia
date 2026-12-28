# Trust and discovery

How a good point of view gets found without a number that fake accounts can raise. Adding a community works today. The rest is a design.

## The rule

**You only ever see trust that starts with you.** Infinipedia would show endorsements from people and communities you chose, and at a lower weight from people they chose. It would never show a total for everyone.

A fake account can endorse anything. Nobody you trust chose it, so it changes nothing you see. Buying ten thousand of them has the same effect as buying none.

The cost is the first visit. Someone who has chosen nobody has no trust to draw on, so they see Wikipedia, our own labelled pages and nothing ranked. That's honest, and it is why the question pages matter more than a feed at first.

## Choosing (works now)

A reader adds communities and collections, and picks one point of view to open first. The others wait in the menu of each article they cover. A collection can include other people's edits, so publishing one is already a form of endorsement.

## Endorsements (next)

An endorsement is a signed, public statement: this account stands behind this exact edit. Like a star on GitHub, except that it names an edit and not a project.

- It names the edit's content ID, so it can't be moved to a later edit.
- It can be withdrawn with a newer statement.
- It is a post or a small record, not a Bitsocial vote. Votes reach readers only as totals, and a total can't say who voted.
- The page says "Endorsed by Ada and 2 others you trust". It never says "4,812 endorsements".

| Endorsed by | Weight |
| --- | --- |
| Someone you chose | 1 |
| Someone they chose | 0.25, and at most 1 for the whole second circle |
| Anyone else | 0, and not shown |

The weights are a starting guess. Test them with real readers before building anything on them.

## The feed (after endorsements)

New edits from the people and communities you chose, newest first. No ranking model. If it grows too long, group it by article.

## Most contested right now (later)

Rank an article by how many **communities you can name** hold different points of view on the same paragraph, then by how recently one changed. Counting edits alone would reward whoever publishes the most. Wikipedia reverts are a weak signal, because most are vandalism.

Until there are enough communities, we choose the list by hand and say so.

## Do we need BSIP-19 directories and mintpass?

**Not now.** [BSIP-19](https://github.com/bitsocialnet/BSIPs/blob/master/BSIPS/bsip-19.md) directories let people vote on which community should hold a topic, and a paid or verified pass makes each vote cost something. That solves a contest between communities. We have one, and it is ours.

Bring it back when **two independent communities want to be the first result for one topic**, or when readers ask for a list of communities we don't choose ourselves. Even then a directory should order what a newcomer browses. It should never pick the point of view someone reads.

## Ways to cheat, and what happens

| Attack | Result |
| --- | --- |
| Create thousands of accounts and endorse | No effect. Nobody chose them. |
| Persuade one trusted person to choose a fake | Limited by the cap on the second circle. Remove that person and it ends. |
| Take over an editor's account | Real damage until readers notice. Show unusual changes and let a community remove an editor. |
| Copy a known name | In a community the address is shown beside every name. A name alone proves nothing. |
| Flood a community's queue | The community's own checks apply. Its readers see nothing until an editor approves. |
