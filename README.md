# HTTPC

**HyperText Transfer Protocol Conjugate** (HTTPC) is a colony.technology research product: an intent-aware, privacy-oriented transport design for human and agent operations.

**Source provenance:** [HTTPC.md](HTTPC.md) is the complete, unedited concept recovered from the owner-designated VPS sidecar archive `/srv/hermes-sidecar/HTTPC.zip` (member `HTTPC.md`). The Hermes credential sandbox was not accessed. The original proposal and this engineering specification are separate records.

## Product thesis

One request can state who may act, what exact effect is permitted, which witnesses must approve, which recipient may execute, and when the authority expires. The transport privacy lane proposes ephemeral sessions and independent multi-hop relays. The authorization lane integrates with [pricklypair](https://github.com/colony-technology/pricklypair), which already has working FIDO/passkey/dice checkpoints and scoped agent delegation.

This repository publishes the proposal, falsifiable security gates and a **bounded executable seam reference**. It does **not** yet ship a new network transport, VPN, anonymity network, browser extension, post-quantum handshake or production security certification.

## Reproduce the implemented primitive

Install Node.js 22 or later. No package installation or credentials required.

`node --test test/seam.test.mjs`

The reference performs canonical parsing of one deliberately narrow operation type, independently compares declared intent to decoded bytes, constructs a domain-/audience-/nonce-/expiry-bound transcript, checks Ed25519 approvals from distinct pre-enrolled public keys, applies an explicit factor quorum, and rejects replay.

A passing check demonstrates these properties **inside the declared fixture only**. It is not a proof of unlinkability, physical security, application-wide intent equivalence, or safe Internet transport. The fixture uses software keys and no external network.

## Documentation

- [HTTPC.md](HTTPC.md): original concept, preserved whole; statements headed “guarantee” are proposals for investigation, not accepted verification.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): layers, precise threat model, protocol compatibility and milestones.
- [docs/CLAIMS.md](docs/CLAIMS.md): what is observed, what is a specification, what requires proof.
- [src/seam.mjs](src/seam.mjs): bounded operation-signature reference.
- [test/seam.test.mjs](test/seam.test.mjs): positive and adversarial tests.

## Verification posture

HTTPC should extend proven TLS/QUIC security properties while testing additional privacy and explicit intent verification, rather than replacing authentication with an identity metaphor. The dipole, winding and identity-matrix constructs are mathematical descriptions pending a network model and a security reduction.

Present standards to build upon: TLS 1.3, QUIC, TLS Encrypted Client Hello (RFC 9849), NIST ML-KEM (FIPS 203), independent mix-network research, WebAuthn, and pricklypair's registered factor policy.

**Status:** research preview / protocol specification / executable bounded seam. **Next gate:** controlled local three-relay packet trace, authenticated sender/receiver binding, replay and substitution checks, padding/latency/cover-traffic tests, an independently audited threat model and real pricklypair service adapter. No customer billing is active for HTTPC.
