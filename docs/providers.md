# Providers

Some jobs are easier with a server that is always on. Nobody should have to use ours. For each job the reader picks from a list, can add an address of their own and can run the service themselves.

## What exists now

| Job | Default | How to change it |
| --- | --- | --- |
| Group records and posts | Three IPFS gateways and two pubsub services run for Bitsocial apps | **Groups → Network providers**. One address per line, up to eight. |
| Email accounts | None. Hidden until a public service exists. | **Your key → Use an account service** |
| Editions you follow | The address the publisher signed | Follow another edition |
| Article text | Wikipedia | Not replaceable yet |

A provider for groups can be slow, refuse a request or see which group you asked for. It cannot change what a group published, because the app checks every record against the group's key. A provider must use HTTPS unless it runs on your own computer, and the app refuses an address with a password in it.

To use your own node, run Kubo with pubsub and allow this site in its CORS settings. Enter `http://127.0.0.1:8080` as the gateway and `http://127.0.0.1:5001/api/v0` for pubsub.

## The pattern for the next ones

Search, feeds, AI writers, source checks and media hosting will follow the same rules.

1. **Add a list when a feature needs it.** An empty settings page helps nobody.
2. **Work without it.** Reading an article, opening a version and following a group must never need a provider of ours.
3. **Bitsocial Forge is one entry.** Same size, same position rules, no special badge.
4. **A custom address is always possible.** The interface is documented, and one working implementation is open source.
5. **Say what it learns.** One sentence beside the choice, such as "sees every search you type".
6. **Check what you can.** A provider returns signed records, so it can hide a version but cannot invent one.
7. **Compare two.** For search and feeds, let a reader see what another provider would have shown.

| Job | What the provider returns | What it could abuse |
| --- | --- | --- |
| Search and index | Addresses of signed versions | Leave results out |
| Feed | An order for signed versions | Push some up |
| AI writer | Drafts for a group's queue | Write badly. An editor still decides. |
| Source check | Whether a phrase was found, and when | Lie. Two checkers can be compared. |
| Media | A file with a content ID | Remove it |
