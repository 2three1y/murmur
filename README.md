# murmur

A gentle, local-first messaging preview.

## Principles

- Identity keys are generated and stored in this browser; no phone number is used.
- The current messaging demo is local-only. The app does not claim network delivery.
- No cryptographic algorithms are hand-rolled.
- The web app is hosted as a static GitHub Pages PWA.

## Current cryptography and limits

- Identity: X25519 key agreement keys generated with the browser's WebCrypto API. The browser stores the private key in local storage.
- Local demo: X25519 shared-secret derivation and AES-256-GCM via WebCrypto. This is a local self-demo, not a reviewed production protocol and not network messaging.
- The app shows a short fingerprint for the public identity. The private-key export is plain text and must be kept private. If the device key is lost and no export exists, the identity cannot be recovered.
- Ed25519/HMAC message signing and network message authentication are not implemented.
- Group messaging with MLS (RFC 9420) is a future plan only; group cryptography is not implemented.

## Status

Identity creation, local persistence, fingerprint display, plaintext key export/import, and the local encrypt/decrypt demo are present in the client. The local demo was verified in a browser. Export/import has only been exercised in the same browser state; fresh-profile recovery has not been verified.

A real 1:1 send/receive relay, Supabase integration, recipient authorization/RLS, and a self-hostable relay are not implemented. The UI truthfully reports that the relay is not configured and that local demo messages are not sent. No Supabase URL or publishable anon key is configured. A service-role key must never be placed in the client.

The News section uses a public GitHub endpoint with a committed fallback and browser cache. Offline operation has not been simulated here, so PWA/offline recovery is not claimed as verified.

## 1:1 plan

The intended 1:1 client encryption is X25519 + AES-256-GCM via browser WebCrypto. The static Pages site cannot itself run a relay server; actual send/receive needs a deployed backend. A secure relay also needs a verifiable binding between the recipient public key and the authorization enforced by the backend. Until that is implemented and tested, Murmur remains local-only.

## Platform

Web app / PWA first, so one codebase covers desktop and mobile. Native shells later.
