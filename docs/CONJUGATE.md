# httpc | the conjugate primitive

The original product ambition is a recognizable protocol for the web: an operation whose authority, effect, protected transport and returned observation can be independently verified. The transport is a carrier of the primitive. The primitive is the relation.

## 1. Mathematical definition

For a finite deterministic operation system, let S be its full states, A its actions, O its externally meaningful observations, and F(s,a)=(o,t) its transition.

Define s ~ t precisely when every finite action word has the same observable trace from s and t. The canonical retained state is the equivalence class π(s). The reduced transition G satisfies

    G(π(s),a) = (o,π(t)) whenever F(s,a) = (o,t).

Aquarius A0 supplies exact quotient equivariance; A18 supplies the cross-form-factor contract. The proof in proofs/Conjugate.lean extends the discrete relationship to action-indexed observations and proves preservation of every finite trace. It does not assume that the underlying state is reversible. The reversible sublane and CRT inverse verifier of 0.2 remain available.

Compute the coarsest quotient by refinement. Start with one block and split whenever the output or destination block differs for any action. A fixed point preserves all observations; induction on trace length proves sufficiency. Every split distinguishes a finite word, so merging any remaining distinct classes changes a future observation. The independent checker enumerates every source edge, verifies the output and destination projection, then checks that refining the quotient itself yields singleton blocks. Its result is a certificate of exact minimality for the declared finite model. The general trace theorem is formal; the concrete compiler/checker is an executable finite verification, not a verified compiler.

Compose weighted transitions using (state, accepted-count). Composition is associative and repeat_add proves exponent addition. Binary lifting prechecks powers of one action and calculates arbitrarily long repeated histories within the configured count width using the selected powers, retaining the final state and exact count of accepted actions. This summarizes logical histories; it does not execute or authorize that many physical requests.

## 2. Network relation

The first custody binds four observations:
- private issuance: the user's actual authority state, the action, the independently verified quotient transition;
- redemption: a fresh blind credential scoped to a service, epoch and exact binary intent;
- execution: a separately decoded operation and integer torsion mirror commitment; only the decoded path selects the object;
- observation: the committed content, independently checked against a pinned Merkle root.

The issuer commits the independently checked quotient table by Merkle root and signs each private transition receipt, binding the blinded message and returned blind-signature digest. The holder verifies the prior class and exact next class against its independently pinned table root. This receipt stays with the holder. The gateway sees only the blind credential and canonical operation, never the holder coordinate, issuer approval or issuance receipt.

The credential is minted using the RFC 9474 RSABSSA-SHA384-PSS-Randomized variant in @cloudflare/blindrsa-ts. The issuer has a distinct RSA key per scope and epoch; it validates holder approval and reserves a quota unit before blind signing. The client binds the credential to the exact intended operation, then redeems it once. The gateway validates scope, expiry, audience, nonce and intent. The issuer may know the holder and scope class, but does not receive the nonce or requested resource. The gateway knows the request and scope, not the holder signing key. Holder identifiers never traverse the redemption message.

The request contains a binary read operation, the declared intent including operation and exact integer mirror commitments, and the blind credential. A different raw path, extra bytes, unsupported action or substituted intent rejects. The gateway derives the effect from the independent byte decoder. Public mirror consistency is not secrecy or additional signature hardness.

HPKE (RFC 9180 base mode, X25519/HKDF-SHA256/AES-128-GCM) protects each request with a fresh context. A domain-separated exporter derives the one-response AES-256-GCM key, and the ciphertext request hash binds the response as associated data. Canonical JSON is framed with a length prefix and random padding. The custom wire format is 4,144 request bytes and 16,412 response bytes. Decryptable policy rejects use the same response frame as success. Malformed outer envelopes may fail before this response path. This is a new experimental application profile on standardized primitives, not wire-compatible RFC 9458 OHTTP.

The ingress forwards the fixed encrypted envelope to a fixed gateway, strips client forwarding metadata by construction and does not follow redirects. The first custody gateway serves a pinned resource manifest; it has no arbitrary outbound network fetch capability. Content proofs bind path, media type and SHA-256 of returned bytes. A gateway holding the real encryption key can still be caught substituting committed content. The root must be independently obtained and pinned. For mutable content, a trustworthy root update and state transition proof are necessary. A committed document is not proof that its claims are true.

## 3. Fundamental contract

    authority observation → exact permitted effect → independently checkable observation

The quotient applies wherever the entire future observation contract is defined. A new web operation type supplies its own complete decoder, state transitions and observation map, and demonstrates equivariance before admission. The cryptographic channel and blind credentials are replaceable implementations of authentication and privacy, not the mathematical basis of equivalence.

Security properties are conditional and compositional: exact observable trace equivalence in the mathematical model; computational binding of Merkle commitments and cryptographic signatures; split application-layer knowledge under non-collusion and pinned keys. None of the algebra establishes Internet anonymity against a global observer. The design must independently measure correlation, traffic classes, padding overhead, collusion assumptions and key distribution. Public VPN/Tor replacement remains the product target.

## 4. First custody

Use npm ci and npm run demo:custody. The CLI initializes separate local role directories, starts an issuer, relay and gateway in distinct processes, obtains a blind credential with an independently verified policy transition receipt, retrieves HTML, checks its committed content and rejects replay. The broader automated journey includes hostile issuers and gateways, persistence and finite quotient checks. See deploy/CUSTODY.md and evidence/conjugate-journey.json.

## 5. Next admissible form factors

- SHC SNP: bind the measured guest, HPKE key, receipt key, policy root and content root to an attestation challenge. Independently verify the full launch and runtime chain.
- Native browser client: signed distribution of trust roots, origin semantics and multi-object resource retrieval; then exact dynamic operation adapters.
- Existing internet: introduce independent relays and provider-hosted origins, standard OHTTP/MASQUE and traffic classes; measure against VPN and Tor under a declared observer model.
- High-value state transitions: integrate physical pricklypair authorization for issuer enrollment and per-operation grants; anonymous token revocation has an epoch boundary, unlike named grant revocation.
- Arbitrary compute: independently verify source-to-quotient equivalence or another sound proof backend before certifying results. Use A18 to admit Aquarius GPU, junction and physical implementations only when the encoding, flow and decoding commute with the same spine.

Research provenance: Aquarius 1.9.0 DOI 10.5281/zenodo.24807975 (Concept DOI 10.5281/zenodo.24620018; Theorems A0, A14, A18, A19, and A20); Winding and Mirrored DOI 10.5281/zenodo.24417767; original httpc.md; recovered torsion runtime in src/product/torsion.mjs. A19's switching theorem is a physical result, not a cryptographic theorem. Physical energy and network guarantees require their own measured evidence.
