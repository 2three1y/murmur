# murmur

A gentle, local-first messaging preview.

## Current implementation

The GitHub Pages PWA provides onboarding, News, a browser-generated X25519 identity, identity export/import controls, and a local-only encryption demo using X25519 + AES-256-GCM via browser WebCrypto. The live app does not send messages over a network. The current identity implementation stores the private-key JWK in browser localStorage without encryption; do not use it for a production identity. Same-browser export/import was tested, not fresh-profile recovery.

Supabase account auth, TOTP MFA, encrypted account-key backup, relay networking, recipient authorization/RLS, signing, and rate limiting are not implemented or configured. The UI must continue to say network messaging is unavailable until working client and server paths are tested. No Supabase project URL or publishable anon key has been supplied; those public values belong in one clearly marked client config slot. Never put a service-role key in browser code.

## Intended account-linked identity design (not implemented)

Generate the X25519 identity keypair on the device. Wrap the private-key bytes client-side with an AES-GCM key derived from the account password using WebCrypto PBKDF2-HMAC-SHA-256 and a high work factor (at least 600,000 iterations, benchmarked on supported devices), with a cryptographically random per-account salt and a fresh random IV. Store only the encrypted identity blob, salt, IV, KDF parameters, and public identity with the authenticated account. Never upload or persist the unwrapped private key, password, or derived wrapping key. TOTP MFA via Supabase Auth gates account access on every device; TOTP is not the wrapping key. New-device restore requires account sign-in, successful MFA, and the account password to unwrap the blob client-side. A forgotten password makes the encrypted identity unrecoverable; the server cannot reset or decrypt it. Keep export/import as an explicit recovery path and retain a local-device fallback for identities not linked to an account.

Encrypt any locally persisted identity blob using the same wrapping key; keep the unwrapped identity only in memory and clear references on lock/sign-out where practical (JavaScript cannot guarantee memory zeroization). Scope local records by authenticated user ID and clear/switch account state on sign-out/account change. Enforce the same ownership server-side with RLS; UI filtering alone is not authorization.

## Intended relay and server protections (not implemented)

The centralized relay stores and returns opaque ciphertext only. It must reject malformed or oversized payloads, constrain all fields server-side, and rate-limit sends per authenticated sender/key. Queue reads are authorized only for the recipient account bound to the recipient public key. Messages are acknowledged/deleted only after the recipient fetched and decrypted the batch. Never decode message contents on the relay. Enable Supabase email confirmation and require enrolled TOTP MFA at the account flow; verify those project settings and policies before claiming protection.

## Threat model and limits

With correct end-to-end encryption, the server can see account identifiers, public keys, ciphertext sizes, timestamps, and routing/delivery metadata; it cannot read message contents or unwrap the private identity blob without the account password. Password-derived encryption remains vulnerable to offline guessing if the blob is stolen, so use a slow KDF, unique random salt, strong passwords, and rate-limited online authentication. TOTP protects account sign-in, not a stolen blob from offline password guessing. A compromised browser/app origin, malicious script or extension, XSS, infected device, password/key capture before wrapping, weak/reused password, or lost password can expose or destroy access. HTTPS, CSP and careful input handling help but do not eliminate those risks. The current app has no account or relay protections and must not imply otherwise.

## Cryptography and scope

Use browser WebCrypto primitives; do not hand-roll cryptography. X25519 + AES-256-GCM is the current local demo only. Message signing/authentication, secure network send/receive, account binding and group messaging are not implemented. MLS (RFC 9420) is a future group-messaging plan only.

## News and offline

News reads recent Murmur development activity from GitHub and falls back to repository news and saved browser cache. The PWA has a service worker; offline behavior has not been simulated in the available browser environment, so offline recovery is not claimed as verified.

## Platform

Web app / PWA first, so one codebase covers desktop and mobile. Native shells later.
