# murmur

A gentle, local-first messaging preview.

## Status

The GitHub Pages PWA provides onboarding, News, a browser-generated X25519 identity, a public-key fingerprint, identity export/import controls, and a local-only encryption demo. The demo uses X25519 + AES-256-GCM via browser WebCrypto; it does not send messages over a network. Identity creation and local encrypt/decrypt have been tested live. Export/import was tested in the same browser state, not a fresh profile.

The relay and Supabase account integration are not configured; real 1:1 network send/receive is not implemented. The UI must continue to say so until the client and backend are connected and tested. No Supabase URL or publishable anon key has been supplied. Put these public client values in one clearly marked client config slot. Never put a Supabase service-role key in browser code.

## Planned account identity

The intended account model binds a Murmur public identity key to the authenticated Supabase user. Generate the keypair on the device and never upload the private key: the account row holds only the public identity and account metadata. On a new device, signing in should restore the account's public identity; the private key still must come from export/import or a safely implemented backup. It does not sync itself. Local identity and message data must be scoped by authenticated account so two accounts on one device cannot read each other's identity, queue, or messages. Account authentication and isolation are not implemented yet.

The intended content encryption is X25519 + AES-256-GCM via browser WebCrypto. Message signing/authentication and secure recipient authorization are not implemented. Do not claim a message was sent unless the relay confirms it.

## Planned relay behavior

The centralized Murmur relay should store opaque ciphertext only. It must hold messages while recipients are offline, deliver queued messages when they reconnect, and remove/acknowledge rows only after the recipient has fetched and decrypted a batch. Reads must be authorized against the signed-in account and its bound recipient public key; a client-supplied key filter alone is not authorization. A self-hostable relay and its table shape, RLS/authentication policy, and deployment instructions remain to be built.

## Cryptography and recovery

X25519 identity keys are generated with browser WebCrypto and currently stored in this browser. Private-key export is plaintext and must be kept private. If the device key is lost and no backup exists, the identity cannot be recovered. Do not hand-roll cryptography.

MLS (RFC 9420) is a future plan for group messaging only; group messaging is not implemented.

## Offline behavior

News has a local cache and committed fallback, and the PWA has a service worker. Offline behavior was not simulated in the available browser environment, so offline recovery is not claimed as verified.

## Platform

Web app / PWA first, so one codebase covers desktop and mobile. Native shells later.
