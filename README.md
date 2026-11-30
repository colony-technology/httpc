# httpc

## 0.3 | Conjugate custody

The fundamental primitive is exact preservation of an authorized observation across state contraction, private credential issuance and execution. The first native custody client obtains a blind, operation-bound credential, verifies the authority transition against a pinned quotient root, and retrieves independently verified HTML through a fixed-size HPKE envelope.

Read [the conjugate primitive](docs/CONJUGATE.md) and [the first client](deploy/CUSTODY.md). Reproduce with npm ci, npm run accept:custody and npm run demo:custody. The original 0.2 computation lane below remains intact.

HyperText Transfer Protocol Conjugate.

Private product build: an authorized computation request enters through an encrypted relay, crosses a semantic and torsion seam, executes on a contracted Aquarius state spine, and returns a certificate that the client can check against the original operation.

The original owner's concept remains in [httpc.md](httpc.md). The previous 0.1 reference remains intact under src/seam.mjs and test/.

## Run

Node.js 22 or later, OpenSSL for the local certificate fixture. The 0.2 lane uses built-in Node modules; 0.3 uses locked cryptographic libraries.

    npm test
    npm run accept
    lean proofs/Spine.lean
    npm run demo

The demo starts two processes on loopback, obtains distinct software approvals, sends the request across both TLS sessions, verifies the returned computation and rejects replay. It removes its local keys and stops its processes at exit.

## Product components

- Client CLI: prepare a byte-exact operation, obtain independent approvals, submit, verify offline.
- Authority: pinned independent Ed25519 keys, quorum, operation scope, epoch, expiry and one-use nonce. The recovered pricklypair primitive supplies the exact integer torsion field, mirrored state, policy dual and semantic seam.
- Relay: fixed-destination TLS 1.3 CONNECT. Outer TLS terminates at ingress; inner TLS terminates at the gateway. The relay cannot read the inner request.
- Gateway: strict binary decoding, pinned trust roster, policy checks, durable one-use nonce reservation, contracted execution, independent inverse check, signed receipt.
- Verifier: independently checks the signed request and receipt, then reconstructs the original state by inverse execution on separate Z/3 and Z/4 residue rails. A valid signature over a false result fails the computation check.
- Proof: formal CRT reconstruction, projected gate commutation, involution, reverse execution and output uniqueness.
- Provider pack: source, private installation and deployment instructions, container template, acceptance journey, evidence and provenance.

The initial executable workload is a bounded Z/12 controlled-swap program. It supports 3–64 registers and up to 4,096 gates, with tighter limits set by the authority configuration. The gateway exposes only the authorized compute endpoint. It is not a general proxy.

## Research

Aquarius A0, A14 and A18 give the mathematical bridge from a full state to an exact retained representation and from one form factor to another. httpc applies that bridge to the separation between execution and verification. See [research transfer](docs/AQUARIUS.md) and [protocol](docs/PRODUCT.md).

## Status

Private integration preview. The original full internet protocol remains the research direction. The measured local transport, exact computation checks and formal algebra have reproducible receipts. Independent provider deployment, anonymous credentials, full-tunnel MASQUE/OHTTP, traffic-shaping and correlation measurements, live physical authority integration, post-quantum interop and an external security review are separate release gates.

No public deployment or billing is part of this pack.
