# Publishing Planetary Desk

Planetary Desk maintains the opening paragraphs of Pluto, Ceres (dwarf planet) and Eris (dwarf planet). It compares the IAU classification with the geophysical definition proposed by Runyon and colleagues. Each edit includes its sources. The first issue was prepared with AI assistance. Article text is shared under CC BY-SA 4.0.

The group uses one Ed25519 signing key. The client pins its public key and IPNS name in `src/data/planetary-identity.json`. An editor with the private key and a Kubo node can publish from any working directory. Frontend repository write access is unnecessary.

## Prepare a revision

Start with the latest signed `edition.json` from the publisher. The initial issue is also distributed as `public/editions/planetary-desk.json`. Save working copies of the index and your private key outside the frontend checkout. Keep a private backup of the key.

On the article’s **History** tab, choose Planetary Desk and copy the current revision CID. Put your edits in `changes.json` in publication order. Include the current parent CID on the first edit to each article. For another edit to that article in the same batch, omit `parent` to build on the preceding edit. The full lead replaces the previous lead. The rest of the pinned Wikipedia excerpt carries over.

```json
[
  {
    "title": "Ceres (dwarf planet)",
    "parent": "<current Ceres revision CID>",
    "lead": "Ceres is the largest body in the asteroid belt between Mars and Jupiter. The IAU calls it a dwarf planet because it has not cleared its orbital neighbourhood. Under the proposed geophysical definition its round shape qualifies it as a planet.",
    "summary": "Explain the orbital criterion used by the IAU.",
    "sources": [
      { "label": "NASA on Ceres", "url": "https://science.nasa.gov/dwarf-planets/ceres/" },
      { "label": "Runyon et al. (2017)", "url": "https://www.hou.usra.edu/meetings/lpsc2017/pdf/1448.pdf" }
    ]
  }
]
```

With Node 22.18 or later, run the publisher from your editorial directory. It verifies the previous index, checks each parent, signs the complete new index and replaces the file atomically. It prints the resulting head CID for each article. A concurrent local writer or stale draft fails without replacing the existing index.

```sh
node /path/to/infinipedia/scripts/planetary-edit.mjs publisher.pem edition.json changes.json
```

## Distribute the index

On the publishing node, import the same key once. Check that the printed IPNS name matches the public identity in the client. Add the signed file and publish the resulting IPFS path under that name. Keep the node available to serve the pinned data and republish the IPNS record. Gateway caching can delay a new issue until the record’s TTL expires.

```sh
ipfs key import --format=pem-pkcs8-cleartext planetary-desk publisher.pem
edition_cid=$(ipfs add -Q edition.json)
ipfs name publish --key=planetary-desk "/ipfs/$edition_cid"
```

Its text is in the menu of the three articles for everyone. A reader who picks Planetary Desk on the **Points of view** page sees it first. The client asks for updates in order: the copy of the signed file in this repository on GitHub, then each default IPFS gateway for the IPNS name. The first valid answer wins, and the pinned key decides what is valid. So committing the new `public/editions/planetary-desk.json` to `master` is enough to reach followers. IPNS keeps working if GitHub doesn't. In December 2026 no node was publishing the IPNS name.

The client checks when a follower opens an article, returns to the tab or reconnects. **Points of view → Planetary Desk updates → Check for updates** refreshes it explicitly. A verified newer issue must extend the history the reader already has. When the gateway fails, readers can still use their last verified issue or the signed one included with the app.

Automatic checks are limited to one per minute in the tab. When every address fails and one answers HTTP 429, both manual and automatic checks pause for at least a minute. The client uses the gateway’s `Retry-After` header when the browser can read it, with a maximum wait of one day. When local storage is available, that pause also carries over to other tabs and reloads.

For local testing, set `VITE_PLANETARY_EDITION_URL` to an HTTP endpoint serving the signed index before starting or building the client. The endpoint must allow browser reads from the client origin. This changes the transport only. The pinned public key still controls which editions the reader accepts. For offline Kubo publishing, run an isolated daemon with `ipfs --offline daemon` and add `--allow-offline` to the name publish command.
