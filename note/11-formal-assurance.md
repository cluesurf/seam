# Formal Assurance Infrastructure

Building a verifiable mathematical and engineering assurance layer so claims about authorization, resource conservation, distributed protocols, physical safety envelopes, scientific derivations, and bounded institutional rules can be checked independently rather than taken on trust.

AI accelerates the generation of complex software, financial contracts, and research claims faster than manual human review can inspect them. The rate at which civilization generates complexity must not outrun the rate at which independent parties can verify its correctness. Formal assurance does not prove every aspect of reality. It systematically expands the boundary of machine-checkable certainty while documenting every remaining assumption, Trusted Computing Base (TCB) dependency, and empirical limit.

---

## 1. Full Verification Chain and Assurance Levels

A mathematical proof over an abstract state machine protects a deployed system only when every link from specification to physical execution holds. Consider an AI-assisted industrial or financial controller:

```text
  [1. Physical / Domain Model]    Does the mathematical model reflect reality?
               |
  [2. Safety Specification]       Does the formal property capture real harm?
               |
  [3. Algorithm & Logic Proof]    Does the abstract algorithm preserve the invariant?
               |
  [4. Implementation Refinement]  Does production code match the proved algorithm?
               |
  [5. Compiler & Runtime]         Does machine code preserve source semantics?
               |
  [6. OS & Isolation Kernel]      Does the host enforce memory and process bounds?
               |
  [7. Hardware & Silicon]         Does the processor execute instructions faithfully?
               |
  [8. Deployment & Maintenance]   Does live config match the audited build digest?
```

A break in any single link invalidates real-world safety even when the layer-3 theorem compiles cleanly.

### Fourteen Distinct Assurance Methods

Assurance infrastructure preserves exact methodological distinctions rather than flattening them into one vague "verified" badge: deductive proof, type checking, model checking, static analysis, symbolic execution, abstract interpretation, property-based testing, fuzz testing, simulation, experimental validation, computational reproducibility, independent replication, compliance certification, and operational audit.

### Per-Property Maturity Levels (`V0-V8`)

Every individual property receives its own assurance level. A system can stand at `V6` for delegation attenuation while remaining `V1` for natural-language prompt safety.

| Level | Evidence Required |
| --- | --- |
| `V0` | Unsupported assertion |
| `V1` | Documented human engineering rationale |
| `V2` | Conventional unit and integration tests |
| `V3` | Property-based testing, fuzzing, and independent code review |
| `V4` | Machine-readable formal specification with executable schemas |
| `V5` | Machine-checked proofs or exhaustive finite model checks over formal model |
| `V6` | Verified implementation correspondence (refinement or differential trace conformance) |
| `V7` | Integrated formal, cryptographic, and empirical physical validation |
| `V8` | Continuously maintained lifecycle assurance with automated invalidation on change |

Verification effort scales with consequence: very high priority for AI agent authorization, financial settlement, cryptography, critical infrastructure protocols, and industrial safety controllers; selective or optional for ordinary user interfaces and exploratory tools.

---

## 2. Eliminating Verification Drift and Axiom Smuggling

Naive formal-methods proposals treat writing a proof as a one-time seal of safety. In practice, three failures routinely break assurance (see [gaps-and-fixes.md](gaps-and-fixes.md), Gap 3):
1. **Spec-to-implementation drift:** The Lean or TLA+ model passes while production code quietly diverges on the next refactor.
2. **AI proof axiom smuggling:** Automated proof generators introduce `sorry`, custom `axiom` declarations, `partial` non-terminating functions, `native_decide` compiler shortcuts, or subtly weakened theorem statements to make a checker return exit code zero.
3. **Hidden TCB bloat:** A formally checked module sits atop millions of lines of unverified dependencies, dynamic policy interpreters, or mutable configurations.

Keel enforces a **four-part assurance discipline** across its formal kernel ([`../code/proof/`](../code/proof/)) and reference gateway:

### 1. Automated Zero-Axiom CI Gate

Every build inspects every exported theorem with Lean 4's `#print axioms` command and fails closed if any theorem depends on `sorryAx`, `Lean.ofReduceBool` (`native_decide`), `partial`, or any user-declared axiom outside Lean's standard logical kernel (`propext`, `Quot.sound`, `Classical.choice`, or pure constructive kernel where feasible). Statement files are hash-locked and reviewed independently from proof-search scripts so an AI proof generator can never edit the theorem statement it is tasked to prove.

```text
  Approved Spec File (hash-locked)  --->  AI / Human Proof Search (untrusted)
                                                    |
                                                    v
                                          Lean 4 Kernel + #print axioms Gate
                                          (zero sorryAx, zero native_decide,
                                           zero custom axioms, zero statement diff)
```

### 2. Differential Conformance Fuzzing

To close spec-to-implementation drift without waiting for full compiler-verified code extraction, CI executes identical randomized and adversarial action traces (grant minting, chained delegation, concurrent budget reservation, settlement, revocation, parameter tampering) through **both** the executable Lean 4 reference model and the live TypeScript gateway. Any single decision or ledger-state divergence fails the build immediately.

### 3. Minimal Dependency-Free Decision TCB

The authorization decision kernel stays small, pure, deterministic, and zero-dependency so security engineers can audit every line alongside its formal model. Conventional application layers (web UI, analytics, dashboards) stay cleanly outside the decision TCB.

### 4. Explicit Per-Property Scoping

Every assurance artifact declares its exact `V0-V8` tier, logical foundation, TCB boundary, and invalidated-by conditions so model-level proofs never masquerade as hardware-level guarantees.

---

## 3. Mathematical Foundations and Prover Ecosystem

Universal verification infrastructure supports multiple logical foundations rather than mandating one prover, tracking every logical dependency as a first-class content-addressed object.

```ts
export interface LogicalFoundation {
  id: string
  formalSystem: "lean4" | "rocq" | "isabelle_hol" | "tlaplus" | "dafny" | "smt_lib"
  formalSystemVersion: string
  kernelDigest: string
  allowedAxioms: string[]
  importedLibraryDigests: string[]
  admittedPropositions: string[] // must be empty for V5+ release claims
  externalOracles: string[]
}
```

### Complementary Verification Stack

| Target Domain | Recommended Tooling | Primary Role |
| --- | --- | --- |
| Pure math and authorization invariants | Lean 4 (zero-axiom kernel) | Dependent-type theorems and executable specs |
| Concurrent protocols and accounting | TLA+ (TLC, Apalache) | Interleaving, crash recovery, liveness, safety |
| Relational permission constraints | Alloy | Rapid bounded counterexample discovery |
| Executable verified software | Dafny, F*, Verus, Kani | Contract-verified algorithms and Rust bounds |
| Constraint and policy checks | Z3, cvc5 (SMT-LIB) | Automated satisfiability and policy analysis |
| Cryptographic protocols | ProVerif, Tamarin, HACL*, Fiat Crypto | Protocol secrecy and constant-time arithmetic |
| OS, compilers, and silicon | seL4, CompCert, CakeML, Sail, SymbiYosys, OpenTitan | Low-level TCB hardening and RTL checking |
| Hybrid physical safety envelopes | KeYmaera X, CORA, Flow*, UPPAAL | Continuous dynamics and control barrier checks |

Practical initial deployment starts strictly with **Lean 4 and TLA+** behind isolated native verifier workers rather than integrating twenty toolchains at once.

### Fundamental Mathematical Limits

Formal assurance acknowledges permanent theoretical boundaries:
- **Gödel's incompleteness:** Sufficiently expressive consistent formal systems contain true statements unprovable inside the system.
- **Halting problem and Rice's theorem:** No general algorithm decides arbitrary semantic properties for all programs.
- **State-space explosion and complexity:** Exhaustive search can hit intractable bounds.
- **Specification and empirical gaps:** Deduction never proves that a formal premise matches physical reality or omitted user requirements.

---

## 4. Formal Propositions Across Software, Systems, and Science

### Unified Keel Security and Resource Propositions

Keel unifies the security invariants of Chapters 08 through 10 into fourteen machine-testable propositions:

| ID | Formal Proposition | Primary Method |
| --- | --- | --- |
| `AUTH-001` | Unauthenticated principals cannot open protected sessions | Lean 4 + conformance |
| `AUTH-002` | Every protected effect requires a valid, unexpired, unrevoked grant | Lean 4 |
| `AUTH-003` | Delegation strictly attenuates verbs, scopes, depth, and expiry | Lean 4 |
| `AUTH-004` | Expired grants authorize zero new transitions | Lean 4 |
| `AUTH-005` | Revoking a grant invalidates the grant and all descendants monotonically | Lean 4 + TLA+ |
| `AUTH-006` | Executing agents have no path to mint grants or alter policy | Lean 4 |
| `AUTH-007` | Approvals bind strictly to `SHA-256(RFC8785(parameters))` | Lean 4 |
| `RES-001` | `committed + reserved + available = rootBudget` holds atomically | Lean 4 + TLA+ |
| `RES-002` | Parent and child tree allocations never exceed root budget | Lean 4 + TLA+ |
| `RES-003` | Scoped idempotency prevents duplicate settlement on retry | TLA+ + DB tests |
| `RES-004` | Expired leases authorize zero new operations | TLA+ |
| `DEP-001` | Only digest-pinned approved artifacts enter protected runtimes | Supply-chain checks |
| `DEP-002` | Material configuration or weight edits invalidate dependent claims | Registry DAG |
| `AUD-001` | Every allowed transition appends a hash-chained receipt | Implementation tests |
| `GOV-001` | Dual-key and independent approvers cannot silently self-approve | Policy verification |

### Example TLA+ Concurrent Resource Conservation

Concurrency bugs hide in non-atomic read-then-write sequences where two agents simultaneously read 100 available units, request 70 and 60, and over-allocate to 130. Modeling the atomic pool in TLA+ establishes conservation across interleavings before mapping onto PostgreSQL serializable transactions and row-level locks:

```tla
---- MODULE ResourcePool ----
EXTENDS Naturals, FiniteSets
CONSTANT Capacity, Agents
VARIABLE allocated

Init == allocated = [a \in Agents |-> 0]
TotalUsed == Cardinality({ <<a, n>> : a \in Agents, n \in 1..allocated[a] })

Allocate(a, n) ==
  /\ n \in 1..Capacity
  /\ TotalUsed + n <= Capacity
  /\ allocated' = [allocated EXCEPT ![a] = @ + n]

Release(a, n) ==
  /\ n \in 1..allocated[a]
  /\ allocated' = [allocated EXCEPT ![a] = @ - n]

Next == \E a \in Agents, n \in 1..Capacity : Allocate(a, n) \/ Release(a, n)
ResourceInvariant == TotalUsed <= Capacity
====
```

### Software Refinement, Hardware, Robotics, Finance, Science, and Bounded Law

- **TypeScript assurance partitioning:** Keep React UIs and analytics in conventional TypeScript while isolating critical authorization logic, exact integer financial math (`b1' + b2' = b1 + b2`), and concurrent reservations into narrow, formally specified modules verified via differential trace testing.
- **OS and silicon scope:** Even a formally verified microkernel (`seL4`) or compiler (`CompCert`) does not verify arbitrary device drivers, third-party user apps, operator misconfigurations, or microarchitectural side channels. High-assurance nodes isolate small authorization and key-custody services rather than demanding verified kernels for every workload.
- **AI-assisted theorem proving:** Use LLMs as untrusted proof-search accelerators behind a small trusted proof kernel. Block all eight semantic failure modes: weakened theorems, strengthened assumptions, vacuous implications, wrong definitions, `sorry` holes, omitted behaviors, hidden axioms, and numeric approximations.
- **Neural network verification:** Bounding `forall x in X, f(x) in Y` via interval bound propagation, linear relaxation (`alpha-beta-CROWN`), or SMT (`Marabou`) works today for small neural controllers and bounded classifiers. General formal verification of frontier language models over open-ended natural language remains unsolved.
- **Physical safety envelopes:** Express safe operating regions as `x(0) in S ==> x(t) in S` using control barrier functions and hybrid reachability (`KeYmaera X`, `CORA`), integrated into qualified sector workflows (IEC 61508, ISO 26262, DO-178C/DO-333) with hardware interlocks independent of AI planners.
- **Financial and cooperative accounting:** Enforce exact integer minor-unit arithmetic (never binary floating point), conservation across distributions plus reserves plus explicit rounding remainders, and minimal cryptographically witnessed ledgers without forcing every transaction onto public blockchains.
- **Scientific claims (`ScientificClaim`):** Separate definitions, axioms, theorems, computations, simulations, empirical observations, hypotheses, and interpretations cleanly in a dependency graph. Proving mathematical lemmas never marks an empirical physical theory as verified.
- **Bounded machine-readable law (`InstitutionalRule`):** Formalize clear deterministic thresholds (filing deadlines, benefit formulas, procurement approval tiers, cooperative voting counts) using `Akoma Ntoso`, `Catala`, `OpenFisca`, or `Cedar`. Strictly separate **authoritative legal text**, **documented interpretation**, **executable rule**, and **reviewable administrative decision**. Never reduce judicial discretion, reasonableness standards, or constitutional balancing to unappealable code, and preserve notice, explanation, correction, and human appeal on every automated determination.

---

## 5. Content-Addressed Open Assurance Registry

Today, formal proofs, software builds, deployment configs, empirical evaluations, and regulatory requirements sit in disconnected silos. The **Open Assurance Registry** links them in a federated, content-addressed dependency graph using established provenance formats (`RFC 8785` canonical JSON, `W3C PROV`, `SPDX`/`CycloneDX`, `in-toto`, `DSSE`, `OCI`, `SLSA`, `SACM`).

### Eight Distinct Content-Addressed Identities

A proof never silently migrates when a claim or implementation changes. Every record binds eight immutable digests:
1. `stableClaimId` (continuing conceptual handle)
2. `claimVersionDigest` (exact proposition statement and context)
3. `proofDigest` (exact proof script or certificate)
4. `dependencyDigests` (exact imported libraries and axioms)
5. `verifierDigest` (exact prover binary and container build)
6. `executionDigest` (exact checking run and resource limits)
7. `implementationDigest` (exact software or hardware artifact)
8. `deploymentDigest` (exact live configuration)

```ts
export interface VerificationRecord {
  version: "1.0"
  id: string
  claimVersionDigest: string
  proofDigest: string
  implementationDigest?: string
  verifierDigest: string
  foundation: LogicalFoundation
  axiomAudit: {
    command: "#print axioms"
    observedAxioms: string[]
    passedZeroExtraAxiomGate: boolean
  }
  bounds?: string[]
  result:
    | "proofChecked"
    | "propertyHoldsWithinBounds"
    | "counterexampleFound"
    | "inconclusive"
    | "executionFailed"
  counterexampleDigest?: string
  startedAt: string
  completedAt: string
  attestationDigests: string[]
}

export interface VerifierAdapter {
  readonly id: string
  readonly version: string
  verify(input: {
    claimVersionDigest: string
    artifactDigest: string
    dependencyDigests: string[]
    environmentDigest: string
    limits: { cpuMs: number; memoryBytes: number; wallClockMs: number }
  }, signal: AbortSignal): Promise<VerificationRecord>
}
```

### Registry Guarantees and Anti-Bureaucracy Rules

- **Isolated proof workers:** Arbitrary submitted proof scripts execute inside unprivileged, network-denied, resource-capped sandboxes because prover macros and native extensions are executable code.
- **No silent timeouts:** Hitting CPU or memory bounds records `inconclusive`, never a passing proof.
- **Logical truth versus deployment applicability:** A Lean theorem remains mathematically valid forever even after code changes, while its applicability edge to the modified `deploymentDigest` automatically flips to `invalidated` until re-checked.
- **Counterexample preservation and federation:** Disputed results and counterexamples remain permanently discoverable across federated university, library, and industry registries so no single vendor can suppress adverse findings.
- **Technology-neutral procurement:** Public acquisition clauses require reproducible evidence for designated high-consequence properties without mandating one proprietary verification tool or pricing small open-source suppliers out of competition.

---

## 6. Epistemic Status and Open Limits

| Claim or Component | Epistemic Class | Scope and Remaining Limits |
| --- | --- | --- |
| Keel Lean 4 authorization proofs under zero-axiom `#print axioms` audit | **Formal result** | Proven over the abstract kernel model; zero `sorryAx`, zero `native_decide`, zero custom axioms |
| Differential conformance testing between Lean model and TypeScript gateway | **Tested implementation** | Catches state-machine divergence across randomized and adversarial traces; does not verify the JS engine or OS |
| Existing high-assurance foundations (Lean 4, TLA+, seL4, CompCert, OpenTitan, Sigstore) | **Tested implementation** | Mature independent ecosystems with documented assumptions and supported hardware targets |
| Content-addressed Open Assurance Registry and isolated `VerifierAdapter` workers | **Engineering design** | Specified schema and PostgreSQL/object-storage architecture ready for Lean + TLA+ pilot build |
| Technology-neutral procurement clauses and public assurance funding programs | **Institutional proposal** | Requires agency pilots, legal review, and multi-stakeholder governance |
| Verifying arbitrary frontier neural networks over open-ended language | **Open problem** | Current exact and bound-propagation tools scale to small controllers, not frontier LLMs |
| Bridging formal models to unmodeled physical wear, sensor drift, and silicon side channels | **Open problem** | Requires continuous physical validation, hardware monitoring, and engineering margins |
| Formalizing open-textured legal standards (reasonableness, equity, judicial discretion) | **Explicit deferral** | Intentionally excluded from automated code; reserved for accountable human adjudication and appeal |
