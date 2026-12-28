# Communities

A community publishes its own point of view on any article. It is an ordinary Bitsocial community, so it runs on a computer its owner controls and no one else can change it. The code and web addresses call it a group.

| In Infinipedia | On Bitsocial |
| --- | --- |
| Community | A community |
| Suggestion | A post waiting for approval, with a link to a signed edit |
| Approved edit | The same post after an editor approved it |
| Discussion | Replies to that post |
| Editor | A moderator, admin or owner |

## The first one

[Open-source AI](https://infinipedia.net/#/group/12D3KooWJzVnrZWMcRN9zKF38no7g25V4J9jKtMWBEUYqaxKq5eZ) asks which AI models are open source. We run it, and it has been open since 28 December 2026. It uses the settings below with its own rules. Its only editor so far is us, and it needs one who isn't.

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
- **`question`** asks people who reply a question. Change it. It slows down a careless bot and nothing more.
- A check that needs a web page, such as SpamBlocker, does not work in Infinipedia yet. A person who meets one is told to use another Bitsocial app.

A rejected post leaves the queue. The writer keeps the edit and can send it to another community.

## What a reader sees

- A community's point of view appears in the menu of every article it changed, once the reader has chosen **Add to my points of view**. It opens first only if they pick it on the **Points of view** page.
- Only edits an editor wrote or approved count. A waiting or unreviewed post never changes an article.
- An edit applies while the paragraph it changed still stands on Wikipedia, word for word. After that it stays in the menu, marked as written for an earlier text.
- The last approved edits stay on the reader's device and work when the community is offline.
- Added communities are checked at most every ten minutes.

## Limits

| Limit | Value |
| --- | --- |
| One post | 40 KB. We send the changed paragraph, never the article. |
| Edits read from one community | The newest 300 |
| Queue, on the public network | Anyone can read it. It isn't private. |
| Names | Addresses only. `.bso` names don't open yet. |
| Finding communities | We link to our own. For any other, someone has to give you the address. There is no directory. |

## How it is built

The network client is about 3.7 MB before compression, so it lives in [a separate worker](../src/lib/community/group.worker.ts) that starts when a reader opens or adds a community. Reading articles never loads it.

The worker checks each record against the community's key and passes plain data to the page. The page then checks the writer's own signature on every edit before it can reach an article. The reader's key stays in the worker. Bitsocial needs a key that can sign its records, so posting needs an account. **Create account** makes one on the device, without an email address.

### Test it

This starts a throwaway node on your computer. It needs [Kubo](https://docs.ipfs.tech/install/command-line/) as `ipfs`, and a copy of pkc-js installed with its database driver, which this repository leaves out.

```sh
PKC_JS=/path/to/node_modules/@pkcprotocol/pkc-js node --test tests/group-local.mjs
```

It takes about 15 seconds. It suggests an edit, approves it as an editor, reads it with the network off, moves the paragraph on Wikipedia and posts a reply.

On 28 December 2026 we did the same on the public network with Open-source AI and three separate browsers. The suggestion was accepted in 2 seconds. Another reader had the approved edit in the article 54 seconds after it was sent. Most of that is the community's node republishing its record.
