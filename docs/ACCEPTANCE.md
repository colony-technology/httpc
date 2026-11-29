# Private product acceptance

Failure modes before implementation:
- unknown binary operation, trailing bytes, out-of-range register, or intent substitution
- different form factors compute different outputs; incorrect result with a valid service signature
- malicious request chooses weaker quorum or reuses a signing key under two identities
- expired grant, wrong audience, wrong recipient, revoked epoch, nonce replay after gateway restart
- invalid TLS certificate or untrusted relay, alternate CONNECT target, forwarded client metadata
- corrupt or substituted receipt, stale request binding, result substitution
- excessive request size, excessive program size, unavailable gateway, unbounded network waits

Acceptance: run the original seam suite, then the real local TLS client → relay → gateway → signed receipt journey. Verify a valid result independently and exercise hostile requests at the gateway. Check same-route replay on a fresh gateway process, network identity separation at the application layer and separate trust roots. Report full Internet privacy, real independent operator deployment, anonymous credential issuance and hardware authority as separate gates.
