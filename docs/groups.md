# Groups

A group is a set of editors with their own rules. It is an ordinary Bitsocial community, so it runs on a computer its owner controls and no one else can change it.

| In Infinipedia | On Bitsocial |
| --- | --- |
| Group | A community |
| Version | A post containing a link to a signed version |
| Proposal | A post waiting for approval |
| Discussion | Replies to that post |
| Editor | A moderator, admin or owner |

## Start your own group

You need a computer that stays online and [bitsocial-cli](https://github.com/bitsocialnet/bitsocial-cli).

1. Install it and leave the node running in its own terminal.

   ```sh
   npm install -g @bitsocial/bitsocial-cli
   bitsocial daemon
   ```

2. In a second terminal, create the group. The command prints its address, which starts with `12D3KooW`.

   ```sh
   bitsocial community create --title "Kitchen Table" --description "Plain explanations of food and drink."
   ```

3. Copy [group.example.json](group.example.json), then change the title, description, rules and question. Under `roles`, put your own public address in place of the example. In Infinipedia it is under **Your key** at the top of the page. Add a line for each editor.

4. Apply the file.

   ```sh
   bitsocial community edit 12D3KooW... --jsonFile group.example.json
   ```

5. In Infinipedia, open **Groups → Open a group** and paste the address. You should see your group with an empty queue and yourself as an editor.

Send people the address of the group page. They can read and follow it without an account.

The settings in that file are the ones [our test](../tests/group-local.mjs) runs, through pkc-js 0.0.198. We have not run the command line steps above from start to finish, so [tell us](https://github.com/bitsocialnet/infinipedia/issues) if one is wrong.

**Back up the group.** Whoever has its key controls it, and losing the key means losing the address. See `bitsocial community export` in the CLI guide.

### What the settings do

- **`publication-match` with `pendingApproval`** accepts a post only if it contains an Infinipedia version, then holds it for an editor. Editors skip it, so their own posts publish at once.
- **`question`** asks people who reply a question. Change it. It slows down a careless bot and nothing more.
- A check that needs a web page, such as SpamBlocker, does not work in Infinipedia yet. A person who meets one is told to use another Bitsocial app.

A rejected post leaves the queue. The writer keeps the signed version and can send it to another group.

## What a follower sees

- Only versions an editor wrote or approved can change an article. A waiting or unreviewed post never does.
- The followed group's versions open by default. If several followed groups changed an article, the first in the reader's list wins.
- A version applies while the paragraph it changed still stands on Wikipedia, word for word. After that, the reader gets Wikipedia's text and a link to the saved version.
- The last approved versions stay on the reader's device and work when the group is offline.
- Followed groups are checked at most every ten minutes.

## Limits

| Limit | Value |
| --- | --- |
| One post | 40 KB. We send the changed paragraph, never the article. |
| Versions read from one group | The newest 300 |
| Queue, on the public network | Anyone can read it. It isn't private. |
| Names | Addresses only. `.bso` names don't open yet. |
| Finding groups | Someone has to give you the address. There is no directory. |

## How it is built

The network client is about 3.7 MB before compression, so it lives in [a separate worker](../src/lib/community/group.worker.ts) that starts when a reader opens or follows a group. Reading articles never loads it.

The worker checks each record against the group's key and passes plain data to the page. The page then checks the writer's own signature on every version before it can reach an article. The reader's key stays in the worker. A guest key cannot post to a group, because Bitsocial needs a key that can sign its records. **Your key** makes one.

### Test it

This starts a throwaway node on your computer. It needs [Kubo](https://docs.ipfs.tech/install/command-line/) as `ipfs`, and a copy of pkc-js installed with its database driver, which this repository leaves out.

```sh
PKC_JS=/path/to/node_modules/@pkcprotocol/pkc-js node --test tests/group-local.mjs
```

It takes about 15 seconds. It sends a proposal, approves it as an editor, reads it as a follower with the network off, moves the paragraph on Wikipedia and posts a reply.
