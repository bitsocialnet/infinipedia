# Trust and discovery

How a good version gets found without a number that fake accounts can raise. Following works today. The rest is a design.

## The rule

**You only ever see trust that starts with you.** Infinipedia shows endorsements from people and groups you follow, and at a lower weight from people they follow. It never shows a total for everyone.

A fake account can endorse anything. Nobody you trust follows it, so it changes nothing you see. Buying ten thousand of them has the same effect as buying none.

The cost is the first visit. Someone who follows nobody has no trust to draw on, so they see Wikipedia, our own labelled pages and nothing ranked. That's honest, and it is why the question pages matter more than a feed at first.

## Following (works now)

A reader follows groups and editions in an order they choose. The first one with a version of the article wins. An edition can include other people's versions, so publishing one is already a form of endorsement.

## Endorsements (next)

An endorsement is a signed, public statement: this key stands behind this exact version. Like a star on GitHub, except that it names a version and not a project.

- It names the version's content ID, so it can't be moved to a later edit.
- It can be withdrawn with a newer statement.
- It is a post or a small record, not a Bitsocial vote. Votes reach readers only as totals, and a total can't say who voted.
- The page says "Endorsed by Ada and 2 others you follow". It never says "4,812 endorsements".

| Endorsed by | Weight |
| --- | --- |
| Someone you follow | 1 |
| Someone they follow | 0.25, and at most 1 for the whole second circle |
| Anyone else | 0, and not shown |

The weights are a starting guess. Test them with real follows before building anything on them.

## The feed (after endorsements)

New versions from the people and groups you follow, newest first. No ranking model. If it grows too long, group it by article.

## Most contested right now (later)

Rank an article by how many **groups you can name** hold different versions of the same paragraph, then by how recently one changed. Counting versions alone would reward whoever publishes the most. Wikipedia reverts are a weak signal, because most are vandalism.

Until there are enough groups, we choose the list by hand and say so.

## Do we need BSIP-19 directories and mintpass?

**Not now.** [BSIP-19](https://github.com/bitsocialnet/BSIPs/blob/master/BSIPS/bsip-19.md) directories let people vote on which community should hold a topic, and a paid or verified pass makes each vote cost something. That solves a contest between groups. We don't have two groups yet.

Bring it back when **two independent groups want to be the first result for one topic**, or when readers ask for a list of groups we don't choose ourselves. Even then a directory should order what a newcomer browses. It should never pick the version someone reads.

## Ways to cheat, and what happens

| Attack | Result |
| --- | --- |
| Create thousands of accounts and endorse | No effect. Nobody follows them. |
| Persuade one trusted person to follow a fake | Limited by the cap on the second circle. Unfollow that person and it ends. |
| Take over a followed editor's key | Real damage until followers notice. Show unusual changes and let a group remove an editor. |
| Copy a known name | The address is shown beside every name. A name alone proves nothing. |
| Flood a group's queue | The group's own checks apply. Its followers see nothing until an editor approves. |
