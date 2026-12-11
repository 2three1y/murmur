# murmur

A from-scratch, end-to-end encrypted messaging app.

## Principles
- Encryption is never hand-rolled. Audited libraries only.
- No plaintext leaves the client.
- Works anywhere a modern browser runs.

## Crypto
- Group messaging: MLS (RFC 9420) for group key agreement and forward secrecy.
- 1:1 messaging: X25519 key agreement with XChaCha20-Poly1305 AEAD via libsodium.
- Key material and message ratchets handled by the above libraries, not by this project.

## Platform targets
- Web app / PWA first, so one codebase covers desktop and mobile.
- Native shells later.

## Status
Scaffold only. Nothing implemented yet.
