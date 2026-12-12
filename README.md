# murmur

A gentle, local-first messaging preview.

## Status

The GitHub Pages PWA currently provides onboarding, News, a browser-generated X25519 identity, a public-key fingerprint, identity export/import controls, and a local-only encryption demo. The local demo uses X25519 + AES-256-GCM via browser WebCrypto; it does not send messages over a network. Identity creation and local encrypt/decrypt have been tested on the live page. Export/import was tested in the same browser state, not a fresh profile.

The relay is not configured and real 1:1 network send/receive is not implemented. The UI must continue to say so until the client and backend are connected and tested. No Supabase URL or publishable anon key has been supplied. Those public client values belong together in one clearly marked client config slot; never put a Supabase service-role key in browser code.

The intended 1:1 content encryption is X25519 + AES-256-GCM via browser WebCrypto. Message authenticity/signing and secure recipient authorization are not yet implemented. Do not claim a message was sent unless the relay confirms it.

## Planned relay behavior

The Murmur-owned centralized relay will store opaque ciphertext only. It must hold messages while a recipient is offline, return only that recipient's queue, and remove/acknowledge a message only after the recipient has fetched and decrypted it. Supabase row-level security must securely bind a signed-in/authenticated client to its own recipient public key; a client-supplied recipient-key filter by itself is not authorization. A self-hosted alternative and its schema, RLS/authentication, and deployment instructions remain to be built.

## Cryptography and recovery

X25519 identity keys are generated with browser WebCrypto and stored in this browser. Private-key export is plaintext and must be kept private. If the device key is lost and no backup exists, the identity cannot be recovered. Cryptographic code uses browser WebCrypto, not hand-rolled algorithms.

MLS (RFC 9420) is a future plan for group messaging only; group messaging is not implemented.

## Offline behavior

News has a local cache and a committed fallback, and the PWA has a service worker. Offline behavior was not simulated in the available browser environment, so offline recovery is not claimed as verified.

## Platform

Web app / PWA first, so one codebase covers desktop and mobile. Native shells later.
