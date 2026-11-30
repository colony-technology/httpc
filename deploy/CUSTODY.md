# First custody | local client

Node.js 22+ and locked npm dependencies. Run:

    npm ci
    npm run accept:custody
    npm run demo:custody
    npm run prove

Manual private local run:

    httpc-custody init ./custody-state
    httpc-custody issuer ./custody-state/issuer/config.json
    httpc-custody gateway ./custody-state/gateway/config.json
    httpc-custody relay ./custody-state/relay/config.json

Run the last three in separate terminals. Use node bin/custody.mjs instead of httpc-custody if the CLI is not installed. The default ports are 19441, 19442 and 19443; init accepts three alternate distinct ports.

    httpc-custody issue ./custody-state/client/config.json /index.html ./ticket.json
    httpc-custody read ./custody-state/client/config.json ./ticket.json ./index.html

The issue and read commands are separate so the user can separate them in time. The ticket is one-use bearer authority scoped to the intended read; keep it private. The client stores its verified policy coordinate. Only one client process may update that file at a time. Issuance reserves quota before signing; a lost reply may require re-enrollment or a reconciled state receipt. Do not reset state files to recover quotas.

Role isolation: the issuer retains the holder public key, per-scope blind-signing key and private policy coordinate; the gateway retains the HPKE key, public issuer key, resource manifest and replay store; the relay has only its configured fixed gateway route. The client holds the holder key, pinned issuer and gateway public keys and pinned content and policy roots. Init is a local fixture that generates the keys; a real deployment uses separate authorized key ceremonies. The demo removes its disposable state at exit.

This is a private loopback prototype. The CLI refuses non-loopback bind addresses. Real provider deployment needs authenticated TLS for issuance and outer relay traffic, a reviewed key provisioning and rotation scheme, separate operator domains, persistent single-writer issuer storage with locking/HA and rollback protection, bounded storage and rate limiting, secure key handling and a protocol audit. The blind RSA library has a software raw-signing path; side-channel resistance must be audited before external use. Tickets already issued remain usable until epoch expiry or a gateway-wide key/epoch revocation; per-holder suspension and revocation stops future issuance immediately. No unlinkable individual immediate revocation claim is made.

The existing 0.2 computation path remains available through httpc and its TLS demo. The new custody transport uses a fixed-size experimental HPKE profile, not a standards-compliant VPN or Tor replacement yet.
