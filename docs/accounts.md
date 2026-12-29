# Bitsocial accounts in Infinipedia

Reading, editing and sharing work without a login. Posting to a [community](groups.md) needs an account, which you can make on your device with **Create account**. It is a Bitsocial key, and the app calls its backup a recovery key.

**Status, December 2026.** Email sign-up works in the interface against a local copy of the service, including logging in on a second device. Email delivery, the anti-spam check, authenticator codes and recovery have not been tested against a public service. `rpc.bitsocialforge.com` does not answer account discovery yet. Until it does, sign-up says that email is unavailable and offers an account on the device. A Bitsocial account lets you sign with the same identity on more than one device. Use the service where you created the account, as in Forum and Seedit.

## Choose an identity

- **Guest.** The first signed change creates a browser key. Logging in leaves it in place. Sign out to use it again on this device. A guest key cannot be recovered after clearing site data.
- **Log in.** Choose **Log in** and enter your email and password. Supply your authenticator code if required. **Change service** chooses a different provider before you enter credentials.
- **Sign up by email.** Choose a name and a login. If the service requests email verification, enter the code and password. You can resume verification in the account menu or correct a mistyped email without changing your identity. When the service advertises a node, signup also tries to start a public author profile. You can retry hosting separately.
- **Account on this device.** **Continue without email** in sign-up opens a form that makes a local identity without any service: choose a name and select **Create account**. If the service does not answer, or the build names none, sign-up shows that form right away. The identity does not sync. Save its recovery key before leaving the device. **Sign up by email** can add a login later. A guest key can sign an edit but cannot post to a community.

**Keep your backup private.** In the account menu select **Show recovery key**. Save the 43-character key somewhere safe. Anyone who holds it can sign as you. To restore, use **Use a recovery key**. Check your public address before signing. For an existing registration, you can recover email login with your key. Use **Change email or password** to update an active login.

Sign-out removes the account from this browser and requests session revocation. The app warns if the service could not confirm revocation. It leaves the guest identity, saved edits and articles, chosen points of view and appearance on this device. Those items do not sync between devices. A key alone cannot reconstruct lost articles or issue history. Keep the signed files too.

## What leaves the browser

- Opening signup or login requests service discovery. The [BSIP-26 client](https://bsips.bitsocial.net/bsip-26) derives an authentication secret and an encryption key locally. Registration sends an email address, a derived authentication secret, an encrypted backup and a signed proof. The password and unencrypted signing key stay in the client. Turnstile loads for signup only if requested by the provider.
- The [BSIP-14 author profile](https://bsips.bitsocial.net/bsip-14) can expose your public address and display name. The account menu shows its hosting status. **Use your own node** takes a trusted RPC origin and its separate node auth key. Moving an existing profile changes the node it points to. Previous posts remain on the original host.
- The service and profile host do not receive your articles from Infinipedia. You choose where to send links and files, and which communities to post to. Recipients can connect signed contributions across apps by their public key. A valid signature identifies a key and makes no claim about the truth of the text.

## Configuration

Accounts use Forge RPC (`wss://rpc.bitsocialforge.com`), the default that every Bitsocial app shares through [`@bitsocial/account-client`](https://github.com/bitsocialnet/account-client). The service has to allow requests from `infinipedia.net`, including its anti-spam widget. To use another service, set `VITE_FORGE_RPC_URL` to its WebSocket origin before starting or building, such as `ws://127.0.0.1:9876` for a local one. Set it to `off` to start with accounts on the device; readers can still name a service themselves. Never put credentials in a Vite variable. Discovery reads `/.well-known/bitsocial-account` over HTTPS, or HTTP for local development. It provides the API, optional hosting node, settings link and any signup challenge. The public service must allow discovery and account requests from the reader. Check email delivery, verification, MFA, Turnstile and profile hosting on the intended service before inviting people to depend on it.

Use a recent browser with Web Crypto Ed25519, Web Locks, IndexedDB and Web Workers over HTTPS or loopback. The account worker encrypts saved credentials and the seed with a non-extractable device key in IndexedDB. The key and encrypted record share a browser origin. Protect access to your browser profile. A worker and local encryption cannot protect a compromised site or device.

Preserve the distinct page and worker policies in [vercel.json](../vercel.json) when self-hosting. The worker uses WebAssembly for Argon2id and connects to user-selected HTTPS and WSS services. The page only needs the listed reader endpoints and the optional challenge provider.

## Local integration check

Use a disposable local Forge alpha instance with a fresh data directory and email delivery disabled. The check creates a synthetic account and hosted profile there. It requires a service at `127.0.0.1:9876` that advertises a local HTTP API and a WebSocket node on that same origin. The regular test suite runs without it.

```sh
node --test tests/forge-local.mjs
VITE_FORGE_RPC_URL=ws://127.0.0.1:9876 corepack yarn build
corepack yarn preview --host 127.0.0.1 --port 5247 --strictPort
```

Open [the local reader](http://127.0.0.1:5247/), create a test account and check its public address and profile status. Sign an edit and open the link in a fresh browser. Log in there, compare addresses, then sign out and confirm that the original browser can still use its own session. Use only disposable accounts on a test service.
