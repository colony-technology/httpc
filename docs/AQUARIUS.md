# Aquarius research transfer

Primary source: Aquarius: Exact Reading and Writing in a Closed Circulation, 1.9.0, DOI 10.5281/zenodo.24807975 (Concept DOI 10.5281/zenodo.24620018; initial v0.3.0 transfer pinned against 1.7.0, DOI 10.5281/zenodo.24660792). Source release receipt records 159 Lean declarations across 19 files (Theorems A0 through A20), zero sorry, zero custom axioms (Lean 4.35.0). The published prototype 1.5.0 is at DOI 10.5281/zenodo.24665054; fluidic energy results are simulated. The GPU measurements and EPFL circuit submissions are separate evidence categories.

## Executable mathematical transfer

A0, StateContraction.lean:
- A0_quotient_map_iff and A0_iter_contraction establish the exact quotient conditions.
- mordell12Equiv splits Z/12 into Z/3 and Z/4. Reconstruction is (4a + 9b) mod 12.
- The wire representation retains all registers and every gate. No security-relevant effect is discarded.

A14, Reversible.lean:
- A14_cswap_involutive and A14_net_perm establish the controlled-swap primitive and reversibility.
- The product generalizes the control test to a selected Z/12 value. A local proof establishes the involution when control and exchange registers are distinct.
- Adjacent equal swaps cancel. A stack reduces this identity to a fixed point in a single pass. The executor normalizes the two exchange indices before cancellation.

A18, SapphireFormFactors.lean:
- A18_form_factor_eval and A18_cross_medium_transfer require matching encodings, commuting flow and factored decoding. A18_compression_lifts_to_all_media requires those same compatibility conditions for the refinement.
- Packed execution and residue-rail verification instantiate that transfer at the digital gate level. The product's Lean proof project_gate establishes commutation for one gate, and reverse_run and output_unique establish the reverse-check implication for arbitrary finite lists of involutions.
- The verifier runs the original uncontracted program backwards, independently of the executor's contraction. If it reaches the exact authorized input, invertibility makes the claimed output unique. It rejects a wrong answer signed by the actual fixture service key.

A19, SwitchAtRest.lean:
- The physical result is about switching stiffness at zero displacement, not a cryptographic primitive.
- Software adopts a separate transaction boundary: no receipt is issued until authorization, nonce reservation, execution and independent result check succeed. This is a software design choice, not a physical energy theorem.

The paper's dark optical seam and multi-medium work guide the architecture; cancellation in a physical field does not establish network anonymity, key secrecy or resistance to an adversary. The exact torsion witness is public consistency data. Cryptographic integrity comes from authenticated transcripts and keys.

## Evidence and limits

The new proof source is proofs/Spine.lean; its checked declarations are listed in evidence/lean-axioms.txt. The executable journey covers all 20,736 choices of three Z/12 registers and control value. It also submits a 2,001-gate program that contracts to one executed gate. The independent inverse checks all original gates. This is a constructed cancellation workload, not a general 2,001× runtime speedup. The finite checks and Lean model are not a formal verification of Node, TLS, or the entire implementation.

The current certificate verifies a deterministic reversible program using linear reverse execution. It is not a succinct argument, general zero-knowledge proof, or constant-time verification of arbitrary inference. The next backend can be Aquarius junction hardware, GPU or a physical implementation once its encoding, transition and decoding satisfy the quotient-spine obligations. Physical hardware energy and cross-machine performance must be measured on that backend.
