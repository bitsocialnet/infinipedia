# Roadmap

What works, what blocks a launch and what comes after. [Strategy](strategy.md) explains why. Updated 29 December 2026.

## What works now

| Area | State |
| --- | --- |
| Reading | Live English Wikipedia, ten interface languages, saved appearance |
| Points of view | A menu beside the title, one line that says whose text it is, a comparison, and a choice of what opens first. [Why it looks like this](design.md) |
| Editing | Rewrite a paragraph, cite a source, say whether AI wrote it, share a link or file. No account. |
| Question pages | 31 pages with their own address and preview image. They work without JavaScript. |
| Source checks | A script finds all 93 quoted phrases in their sources. [How to maintain them](question-pages.md) |
| Communities | Public queue, approval, discussion and offline reading. [Open-source AI](groups.md#the-first-one) is live on our node. |
| Discussion | A tab on every article. New discussions go to [one general community](groups.md#discussion) on our node, which we moderate. |
| Network | Communities load over direct connections, with web services as a backup. **Settings** shows the connections on a map, and every address can be replaced. Articles still come from Wikipedia. [Details](providers.md) |
| Accounts | An account on the device works. Email sign-up is built and hidden until a public service exists. [Details](accounts.md) |

Tested on the public network: suggesting, approving, and reading the result in the article, through web services. Over direct connections: opening a community and an edit's discussion, sending a post that the community refused, and starting, reading, answering and removing a discussion. Tested on a local node: the same, plus offline reading and replies. Not tested: a community with thousands of posts, Firefox and a physical phone.

## What blocks Hacker News

1. **A person reads every claim on the ten AI model pages.** The script finds the words. Only a person can say whether they support the claim. [Checklist](question-pages.md#review-a-page). About two hours. When it's done, put the reviewer's name on the pages.
2. **One editor who isn't us** in Open-source AI. Otherwise "who is using it?" has no answer.
3. **Five observed sessions** from the [pilot script](reader-pilot.md), with at least two people sending a second edit unprompted.

Everything else can wait.

## Next steps, in order

1. Open the site on a phone. Paste `/q/open-source-ai/` into a chat to see its preview.
2. Read the first edit in Open-source AI against its source. An AI wrote it and an AI approved it to test the community, and it says nobody has checked it.
3. Review the ten model pages with the checklist and sign them with a name. Then post their openings in Open-source AI.
4. Ask one person who writes about AI licensing to be its second editor.
5. Run the five sessions. Fix the first place two people get stuck.
6. Decide whether one sum is enough to keep spam out of discussions on a busy day. [The options](groups.md#discussion)
7. Announce. Use the [questions we expect](questions-we-expect.md) that morning.

## After the launch

| What | Why it waits | What it needs |
| --- | --- | --- |
| Choosing which community a discussion goes to | We run the only one that takes them | A second community that does |
| Infinipedia Pass and a voted list of points of view | Needs at least three communities, and 5chan Pass and Seedit Gold in use first | [The proposal](directory-and-discussion.md) |
| Endorsements and a feed | Useful once a reader adds a few people | [A signed post format](trust-and-discovery.md), no server |
| AI drafting into a community's queue | Needs a community that wants it | [A script the community runs](ai-editions.md) with its own model key |
| Email sign-up | No public account service yet | Set the default host in `src/lib/accounts/client.ts` and have the service allow this site |
| `.bso` names for communities | Addresses work, and names need a resolver in the browser | A resolver provider |
| Most contested right now | Needs enough activity to rank | Counting edits per article from communities people added |
| Weekly digest | Needs editors who publish weekly | The feed |

## Later, and only with a service behind it

These need something that stays online. Nobody should have to use ours. Each gets a list of [providers](providers.md) the reader can change, and a way to run it yourself.

- Search across every community and edit.
- An index of every point of view on an article, including communities the reader hasn't added.
- Hosted AI writers, for communities that don't want to run a script.
- Source checking on a schedule for communities that ask for it.
- Media hosting.
- Hosting for communities without their own node.
- A copy of Wikipedia that doesn't depend on Wikipedia's servers.

## What we won't do

- A community per article. It would need millions of nodes online.
- A global score. It is the first thing fake accounts would buy.
- Millions of AI articles.
- Require an account to read.
