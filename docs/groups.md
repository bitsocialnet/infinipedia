# Communities

A community publishes its own point of view on any article. It is an ordinary Bitsocial community, so it runs on a computer its owner controls and no one else can change it. The code and web addresses call it a group.

| In Infinipedia | On Bitsocial |
| --- | --- |
| Community | A community |
| Suggestion | A post waiting for approval, with a link to a signed edit |
| Approved edit | The same post after an editor approved it |
| Discussion about an edit | Replies to that post |
| Discussion about an article | A post that links to the article, and its replies |
| Editor | A moderator, admin or owner |

## The first one

[Open-source AI](https://infinipedia.net/#/group/12D3KooWJzVnrZWMcRN9zKF38no7g25V4J9jKtMWBEUYqaxKq5eZ) asks which AI models are open source. We run it, and it has been open since 28 December 2026. It uses the settings below with its own rules. Its only editor so far is us, and it needs one who isn't.

## Discussion

The **Discussion** tab of an article lists every post about it from two places: the communities a reader added, and [Infinipedia Discussion](https://infinipedia.net/#/group/12D3KooWEeVB45mSbAXpkQVRwBT6AQz6XEq8TgFzfd1ttm5U2pUd). New discussions go to the second one. We run it on our node, and it has been open since 29 December 2026. Edits suggested to a community the reader added appear in the same list once an editor approved them.

- A discussion is an ordinary post whose link is the article, such as `https://infinipedia.net/#/wiki/Pluto`. Any Bitsocial app can open it, and that link is how the tab finds it.
- Posts appear at once. Nobody approves them first. A new account answers one sum, and an account can start 5 discussions and write 30 replies an hour. A sum stops only the simplest bots.
- Writers can remove their own posts. A community's editors can remove anyone's. Copies may stay on other computers.
- A post is plain text. Web addresses become links, and images don't load.

Its settings are in [discussion.example.json](discussion.example.json). To run your own, follow the steps below with that file. For now the app only sends new discussions to ours. Yours still shows up on the article for everyone who added your community.

Before a large announcement, decide whether a sum is enough. The node can also ask an AI model to check each post, which costs money, or hold the first post of every account for approval.

## Start your own

You need a computer that stays online and [bitsocial-cli](https://github.com/bitsocialnet/bitsocial-cli).

1. Install it and leave the node running in its own terminal.

   ```sh
   npm install -g @bitsocial/bitsocial-cli
   bitsocial daemon
   ```

2. In a second terminal, create the community. The command prints its address, which starts with `12D3KooW`.

   ```sh
   bitsocial community create --title "Kitchen Table" --description "Plain explanations of food and drink."
   ```

3. Copy [group.example.json](group.example.json), then change the title, description, rules and question. Under `roles`, put your own public address in place of the example. In Infinipedia it is under **Your account** at the top of the page. Add a line for each editor.

4. Apply the file.

   ```sh
   bitsocial community edit 12D3KooW... --jsonFile group.example.json
   ```

5. In Infinipedia, choose **Points of view** at the bottom of any page and paste the address under **Add a community**. You should see your community and yourself as an editor.

Send people the address of that page. They can read it and add it without an account.

Steps 2 to 4 are how we made Open-source AI, with bitsocial-cli 0.24.0 on a node that was already running. If one fails for you, [tell us](https://github.com/bitsocialnet/infinipedia/issues).

**Back up the community.** Whoever has its key controls it, and losing the key means losing the address. See `bitsocial community export` in the CLI guide.

### What the settings do

- **`publication-match` with `pendingApproval`** accepts a post only if it contains an Infinipedia edit, then holds it for an editor. Editors skip it, so their own posts publish at once.
- **`commentEdit`** in an `exclude` list lets writers remove their own posts without passing that check.
- **`question`** asks people who reply a question. Change it. It slows down a careless bot and nothing more.
- A check that needs a web page, such as SpamBlocker, does not work in Infinipedia yet. A person who meets one is told to use another Bitsocial app.

A rejected post leaves the queue. The writer keeps the edit and can send it to another community.

## What a reader sees

- A community's point of view appears in the menu of every article it changed, once the reader has chosen **Add to my points of view**. It opens first only if they pick it on the **Points of view** page.
- Only edits an editor wrote or approved count. A waiting or unreviewed post never changes an article.
- A writer can change the text of a post later, even after approval. Infinipedia ignores that and keeps the edit the editor approved. To correct it, suggest a new one.
- An edit applies while the paragraph it changed still stands on Wikipedia, word for word. After that it stays in the menu, marked as written for an earlier text.
- The last approved edits stay on the reader's device and work when the community is offline.
- Added communities are checked at most every ten minutes.

## Limits

| Limit | Value |
| --- | --- |
| One post | 40 KB. We send the changed paragraph, never the article. |
| Edits and discussions read from one community | The newest 300 of each. Older ones leave the list, and their links stop opening in Infinipedia. |
| Queue, on the public network | Anyone can read it. It isn't private. |
| Names | Addresses only. `.bso` names don't open yet. |
| Finding communities | We link to our own. For any other, someone has to give you the address. There is no directory. |

## How it is built

The network client is about 3.7 MB before compression, so it lives in [a separate worker](../src/lib/community/group.worker.ts) that starts when a reader opens or adds a community, or opens a Discussion tab. Reading articles never loads it.

The worker checks each record against the community's key and passes plain data to the page. The page then checks the writer's own signature on every edit before it can reach an article. The reader's key stays in the worker. Bitsocial needs a key that can sign its records, so posting needs an account. **Create account** makes one on the device, without an email address.

### Test it

This starts a throwaway node on your computer. It needs [Kubo](https://docs.ipfs.tech/install/command-line/) as `ipfs`, and a copy of pkc-js installed with its database driver, which this repository leaves out.

```sh
PKC_JS=/path/to/node_modules/@pkcprotocol/pkc-js node --test tests/group-local.mjs
PKC_JS=/path/to/node_modules/@pkcprotocol/pkc-js node --test tests/discussion-local.mjs
```

Each takes about 20 seconds. The first suggests an edit, approves it as an editor, reads it with the network off, moves the paragraph on Wikipedia, posts a reply, and changes a post after its approval. The second starts discussions with the settings in `discussion.example.json`, replies, and removes them as a moderator and as the writer.

On 28 December 2026 we did the same on the public network with Open-source AI and three separate browsers. The suggestion was accepted in 2 seconds. Another reader had the approved edit in the article 54 seconds after it was sent. Most of that is the community's node republishing its record.

On 29 December 2026 we did it with Infinipedia Discussion, over direct connections. A post written in Chromium reached a second browser, Safari's engine, 9 seconds after it was sent. After its writer removed it, it was gone there within 8 seconds.
