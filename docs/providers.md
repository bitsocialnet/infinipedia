# Providers

Some jobs are easier with a server that is always on. Nobody should have to use ours. For each job the reader picks from a list, can add an address of their own and can run the service themselves.

## What exists now

| Job | Default | How to change it |
| --- | --- | --- |
| Finding who has a community | Four peer finders run for Bitsocial apps | **Settings → Service addresses**. One address per line, up to eight. |
| Community records and posts, when no peer answers | Three IPFS gateways and two pubsub services | **Settings → Service addresses** |
| Email accounts | None. Hidden until a public service exists. | **Create account → Use another sign-up service** |
| Collections you added | The address its publisher signed | Add another collection |
| Article text | Wikipedia | Not replaceable yet |

## Direct connections

Communities load straight from other computers. The browser asks the peer finders who has a community, connects to those computers over WebTransport or secure WebSocket, and checks what they send against the community's key. If nobody answers within 12 seconds, it uses the gateways and pubsub services for five minutes and then tries again. **Settings → Network** can turn off either route.

Infinipedia as a whole is not peer-to-peer. Article text, pictures and search suggestions come from Wikipedia, and this website from its host.

**Your connections** in the settings lists the computers and shows them on a map. While it is open, the app sends their IP addresses to freeipapi.com to estimate where they are.

## What a provider can do

A provider for communities can be slow, refuse a request or see which community you asked for. It cannot change what a community published, because the app checks every record against the community's key. A provider must use HTTPS unless it runs on your own computer, and the app refuses an address with a password in it.

To use your own node, run Kubo with pubsub and allow this site in its CORS settings. Choose **Web services only**, then enter `http://127.0.0.1:8080` as the gateway and `http://127.0.0.1:5001/api/v0` for pubsub.

## The pattern for the next ones

Search, feeds, AI writers, source checks and media hosting will follow the same rules.

1. **Add a list when a feature needs it.** An empty settings page helps nobody.
2. **Work without it.** Reading an article, opening an edit and adding a community must never need a provider of ours.
3. **Bitsocial Forge is one entry.** Same size, same position rules, no special badge.
4. **A custom address is always possible.** The interface is documented, and one working implementation is open source.
5. **Say what it learns.** One sentence beside the choice, such as "sees every search you type".
6. **Check what you can.** A provider returns signed records, so it can hide an edit but cannot invent one.
7. **Compare two.** For search and feeds, let a reader see what another provider would have shown.

| Job | What the provider returns | What it could abuse |
| --- | --- | --- |
| Search and index | Addresses of signed edits | Leave results out |
| Feed | An order for signed edits | Push some up |
| AI writer | Drafts for a community's queue | Write badly. An editor still decides. |
| Source check | Whether a phrase was found, and when | Lie. Two checkers can be compared. |
| Media | A file with a content ID | Remove it |
