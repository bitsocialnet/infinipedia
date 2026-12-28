# Roadmap

What works, what blocks a launch and what comes after. [Strategy](strategy.md) explains why. Updated 28 December 2026.

## What works now

| Area | State |
| --- | --- |
| Reading | Live English Wikipedia, ten interface languages, saved appearance |
| Writing | Rewrite a paragraph, cite a source, say whether AI wrote it, sign, share a link or file. No account. |
| Question pages | 31 pages with their own address and preview image. They work without JavaScript. |
| Source checks | A script finds all 93 quoted phrases in their sources. [How to maintain them](question-pages.md) |
| Groups | Real Bitsocial communities with a public queue, approval, discussion and following. [How they work](groups.md) |
| Providers | The IPFS gateways and pubsub services for groups can be replaced under **Groups**. [Details](providers.md) |
| Updates to Wikipedia | A signed version stays in place while its paragraph is unchanged, and the page says so |
| Accounts | A key on the device works. Email sign-up is built and hidden until a public service exists. [Details](accounts.md) |

Tested: proposal, approval, following, offline reading and replies against a real local node, and reading public Bitsocial communities through the default providers. Not tested: publishing to a group over the public network, a group with thousands of posts, Firefox and a physical phone.

## What blocks a release

1. **Deploy this work.** Nothing here helps anyone until it is live.
2. **Look at it on a real phone.** Automated checks cover the size, not the feel.

## What blocks Hacker News

1. **A person reads every claim on the ten AI model pages.** The script finds the words. Only a person can say whether they support the claim. [Checklist](question-pages.md#review-a-page). About two hours. When it's done, put the reviewer's name on the pages.
2. **One real group with a public queue, and one editor who isn't us.** Otherwise "who is using it?" has no answer.
3. **Five observed sessions** from the [pilot script](reader-pilot.md), with at least two people sending a second version unprompted.

Everything else can wait.

## Next steps, in order

1. Deploy, then open `/q/open-source-ai/` on a phone and paste the link into a chat to see its preview.
2. Review the ten model pages with the checklist and sign them with a name.
3. Run the first group on a node we control, using [the example settings](group.example.json). Name: something about AI licensing. Move the ten model openings into it as posts.
4. Ask one person who writes about AI licensing to be its second editor.
5. Run the five sessions. Fix the first place two people get stuck.
6. Announce. Use the [questions we expect](questions-we-expect.md) that morning.

## After the launch

| What | Why it waits | What it needs |
| --- | --- | --- |
| Endorsements and a feed | Useful once a reader follows a few people | [A signed post format](trust-and-discovery.md), no server |
| AI drafting into a group's queue | Needs a group with a queue first | [A script the group runs](ai-editions.md) with its own model key |
| Email sign-up | No public account service yet | Set the default host in `src/lib/accounts/client.ts` and have the service allow this site |
| `.bso` names for groups | Addresses work, and names need a resolver in the browser | A resolver provider |
| Most contested right now | Needs enough activity to rank | Counting signed versions per article from followed groups |
| Weekly digest | Needs editors who publish weekly | The feed |

## Later, and only with a service behind it

These need something that stays online. Nobody should have to use ours. Each gets a list of [providers](providers.md) the reader can change, and a way to run it yourself.

- Search across every group and version.
- An index of all versions of an article, including groups the reader doesn't follow.
- Hosted AI writers, for groups that don't want to run a script.
- Source checking on a schedule for groups that ask for it.
- Media hosting.
- Hosting for groups without their own node.
- [BSIP-19](https://github.com/bitsocialnet/BSIPs/blob/master/BSIPS/bsip-19.md) directories, once two independent groups want the same topic.
- A copy of Wikipedia that doesn't depend on Wikipedia's servers.

## What we won't do

- A community per article. It would need millions of nodes online.
- A global score. It is the first thing fake accounts would buy.
- Millions of AI articles.
- Require an account to read.
