# httpc claim register / 2026-11-21

The original author proposal is preserved in `httpc.md`; this table gives every public statement an evidence category.

| Claim | Status | Required external gate |
|---|---|---|
| One request binds exact declared intent to independently decoded operation in a narrow canonical schema | Executable software fixture | Integration against a real external target, adversarial independent decoder |
| Distinct Ed25519 software keys can satisfy a defined threshold; replay and wrong audience rejected | Executable software fixture | Real device ceremonies, real receiving service, audit |
| FIDO, passkey and dice factors may authorize using pricklypair | Separate live pricklypair developer preview (physical enrollment observed) | Full combined live approvals, independent service execution |
| Dipole cancellation hides source/destination identity from any observer | Hypothesis / mathematical analogy | Formal network observation model; information bound and multi-vantage traces |
| R0=1 and zero branching for all real network traffic | Unverified idealization | DNS/connection/retry/relay packet traces and explicit event count |
| Zero-winding mix routing makes traffic analysis impossible | Unverified | Independent adversarial correlation experiments with compromised relays |
| Zero linkability, indistinguishability from thermal noise | Unverified | Formal definition and empirical fingerprint/correlation benchmarks |
| Forward secrecy, secure zeroization, no persistent identifiers | Proposed controls | Authenticated ephemeral channel, memory lifecycle audit, metadata controls |
| Post-quantum ML-KEM hybrid operation | Roadmap only | Deployed standard implementation, interoperability and downgrade tests |
| Quantum-token/no-cloning physical root | Research only | Hardware experiments, formal protocol |
| Production httpc network, browser upgrade and VPN replacement | Product direction | Working transport, deployment/compatibility measurements and external security audit |

## Version 0.3.0

The exact finite-trace preservation theorem, checked quotient, blind issuance, fixed-size envelopes and committed-content retrieval are implemented and reproduced in [the custody acceptance journey](../evidence/conjugate-journey.json). The computation journey remains in [its acceptance record](../evidence/journey.json).
