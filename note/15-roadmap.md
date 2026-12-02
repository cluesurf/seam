# Integrated Implementation Roadmap

This chapter consolidates all fifteen domains into a single execution sequence. Its governing principle is **standalone value**: every early deliverable must justify its existence through immediate engineering, scientific, or institutional utility before any downstream layer exists.

The roadmap is designed to remain useful across radically different futures: whether artificial general intelligence arrives rapidly, unfolds over decades, triggers abrupt labor displacement, or stalls behind energy and hardware constraints. Every component must survive government disagreement, corporate resistance, funding dry spells, institutional capture, and founder departure.

---

## 1. The Fifteen Domains and Five Power Axes

Intelligence is only one of five interlocking forms of technological power:

| Power axis | Meaning | Architectural response |
| --- | --- | --- |
| **Intellectual** | Ability to investigate, model, and solve problems | Open intelligence commons and public education |
| **Computational** | Ability to run and train intelligent systems | Federated compute from workstations to regional clusters |
| **Productive** | Ability to manufacture physical goods and services | Open industrial knowledge graphs and modular production |
| **Economic** | Beneficial ownership of automated productive capital | Three-compartment ownership, cooperatives, and equity funds |
| **Institutional** | Authority to set, audit, and enforce rules | Separated roles, enforceable rights, and credible exit |

Solving only one axis leaves the other four concentrated. True technological sovereignty requires meaningful access, viable alternatives, enforceable rights, broad productive participation, and credible exit without demanding personal autarky over fabs or power grids.

---

## 2. Twenty Architectural Invariants

Every software module, contract, and institutional charter is audited against twenty invariants separated strictly between **formalizable invariants** (mechanically checkable in code and Lean 4) and **institutional invariants** (enforced through law, governance, competition, and exit).

### Formalizable Invariants

| ID | Invariant | Verification target |
| --- | --- | --- |
| **I02** | Authority separation | Intelligence proposes actions and holds zero execution keys |
| **I03** | Explicit authorization | Every consequential action requires a valid signed grant |
| **I04** | Authority conservation | Child grants strictly attenuate parent verbs, scopes, and expiry |
| **I05** | Resource conservation | `committed + reserved + available = root_budget` atomically |
| **I06** | Independent verification | Zero-axiom proofs, differential tests, and hash-chained receipts |
| **I08** | Portability | Models, data, and workloads migrate cleanly across operators |
| **I10** | Privacy | Personal data remains strictly partitioned from public ledgers |
| **I13** | Interoperability | Independent implementations interoperate over open protocols |

### Institutional Invariants

| ID | Invariant | Governance mechanism |
| --- | --- | --- |
| **I01** | Human autonomy | Local execution defaults and final human authority |
| **I07** | Contestability | Formal administrative appeals and public dispute trails |
| **I09** | Credible exit | Forkable specs and zero lock-in migration pathways |
| **I11** | Distributed control | No universal kill switch or single operational choke point |
| **I12** | Productive participation | Member-owned cooperatives and broad capital access |
| **I14** | Scientific freedom | Protected independent research and adversarial review |
| **I15** | Proportionality | Restrictions match verified, documented catastrophic risk |
| **I16** | Institutional accountability | Public budgets, funding caps, and rotating independent audits |
| **I17** | Emergency limitation | Statutory basis, narrow scope, and automatic sunset timers |
| **I18** | Resilience | Graceful local degradation when federations fracture |
| **I19** | Correctability | Public versioned error logs and mandatory correction trails |
| **I20** | Institutional continuity | Founder-independent custody, succession, and stress drills |

### System-Wide Capability Design Rule

Every consequential capability across agents, providers, cooperatives, and public agencies must answer nine explicit questions before deployment: (1) who exercises it, (2) who authorizes it, (3) what resource budget bounds it, (4) what hard boundaries constrain it, (5) who independently verifies it, (6) who bears legal liability for failure, (7) how affected parties appeal it, (8) how authority is revoked immediately, and (9) what independent alternative remains if the operator fails.

---

## 3. Cross-Domain Dependency Graph and Prioritization

Early work deliberately prioritizes software protocols, formal verification, and public research over capital-intensive hardware and factories.

### Critical Path

1. Publish the open architecture library, gap audit, and epistemic labeling standard.
2. Specify and ship the zero-dependency machine authorization protocol ([`../rule/protocol.md`](../rule/protocol.md)) and local gateway (`code/`).
3. Mechanize base security invariants in Lean 4 (`code/proof/`) with automated zero-axiom CI and differential conformance testing.
4. Obtain independent external technical reviews and adversarial security audits.
5. Demonstrate interoperability across independent implementations and local agent ecosystems (including MCP servers).
6. Run bounded institutional pilots (universities, security labs, public libraries, or municipal offices).
7. Transition to diversified recurring funding and independent multi-maintainer governance.
8. Expand into federated compute, industrial dependency atlases, cooperative ownership pilots, and international reciprocity.

### Resource Prioritization Matrix (P0-P4)

| Project | Initial capital | Feasibility | Architectural leverage | Priority |
| --- | --- | --- | --- | --- |
| Public architecture and gap library | $0 to $5K | Very high | Very high | **P0** |
| Machine authorization protocol and gateway | $1K to $25K | High | Very high | **P0** |
| Pure Lean 4 formal kernel and conformance suite | $1K to $20K | High | Very high | **P0** |
| Relationship and institutional memory system | $0 to $10K | Very high | High | **P0** |
| Interactive educational demonstrations | $0 to $5K | Very high | High | **P1** |
| Technological dependency observatory | $1K to $20K | High | High | **P1** |
| Open model and assurance registry | $1K to $25K | High | High | **P1** |
| Industrial dependency atlas | $5K to $50K | Medium-high | High | **P1** |
| Federated defensive threat exchange | $10K to $100K | Medium | Very high | **P2** |
| Computing cooperative pilot | $50K to $500K | Medium | High | **P2** |
| Productive ownership pilot | $100K to $1M+ | Medium | Very high | **P2** |
| Community manufacturing facility | $250K to $2M+ | Low initially | High | **P3** |
| Regional computing facility | $10M to $60M+ | Low initially | High | **P3** |
| Leading-edge semiconductor fab | Billions | Extremely low | High | **P4** |

### Legal Entity Staging

Per [gaps-and-fixes.md](gaps-and-fixes.md) (Gap 4), avoid spawning premature legal bureaucracies. Legal structure grows strictly behind real volume and capture pressure: (1) open-source repositories immediately, (2) fiscal sponsorship once charitable grants arrive, (3) independent nonprofit research institute when recurring funding justifies dedicated staff, (4) neutral standards consortium once multiple independent implementers participate, (5) cooperative entities only when real members and productive assets exist, and (6) legally separate advocacy entities if sustained lobbying becomes necessary. Commercial entities and nonprofits maintain strict arm's-length contracts and segregated asset custody.

---

## 4. Integrated Technical Stack and Verification Pipeline

Ten reusable software layers (Identity, Authorization, Resources, Evidence, Execution, Coordination, Governance, Economics, Knowledge, and Interfaces) share three universal primitives (`ResourceAmount`, `CapabilityGrant`, `EvidenceRecord`) and one ten-step execution lifecycle:

1. Authenticate requesting principal.
2. Validate canonical action and resource parameters.
3. Verify capability signatures, ancestry, expiry, and revocation.
4. Check resource availability and parameter-bound human approvals.
5. Atomically reserve resources in the budget ledger.
6. Dispatch through an isolated execution adapter.
7. Capture outcome or failure state.
8. Settle actual consumption (`commit` or `release` refund).
9. Append and sign a hash-chained `EvidenceRecord`.
10. Expose instant revocation, dispute, and audit paths.

Initial deployments stay intentionally simple: TypeScript or memory-safe binaries, zero-dependency local gateways, PostgreSQL for structured registries and queues, S3-compatible object storage, OIDC/SPIFFE identity where needed, and Lean 4 + TLA+ for formal modeling. Heavy distributed infrastructure (Kafka, Kubernetes, dedicated graph stores) enters only when measured load demands it.

### Nine-Step Formal Assurance Pipeline

```text
Requirements -> Mathematical spec -> Lean 4 / TLA+ model -> Zero-axiom proofs
  -> Reference implementation -> Property and concurrency tests
  -> Differential model-to-code conformance -> External audit -> Operational evidence
```

Every proof run enforces automated `#print axioms` checks rejecting `sorryAx`, `native_decide`, and custom axioms, paired with randomized differential traces comparing the Lean 4 reference model directly against the running TypeScript gateway ([gaps-and-fixes.md](gaps-and-fixes.md), Gap 3).

---

## 5. Eight-Layer Defense in Depth

Safety avoids both unrestricted proliferation and centralized safety monopolies through eight independent defensive layers:

| Layer | Control boundary |
| --- | --- |
| **1. Model development** | Training safeguards, evaluations, and interpretability |
| **2. Release governance** | Independent red-teaming and risk-tiered access (`R0`-`R5`) |
| **3. Identity and authorization** | Signed, attenuated, single-task capabilities |
| **4. Execution boundaries** | OS/microVM isolation, mediated tools, credential brokers |
| **5. Resource constraints** | Atomic integer budgets across parent/child agent trees |
| **6. Physical safety** | Deterministic industrial PLCs and hardware safety controllers |
| **7. Defensive coordination** | Signed threat evidence feeds with local enforcement sovereignty |
| **8. Recovery and oversight** | Tamper-evident receipts, instant revocation, appeals, and audits |

### Honest Containment Boundaries

External gateways provide strong, practical defense for tool-using and near-frontier AI systems on defender-owned infrastructure. They do **not** run on an attacker's private GPU cluster (Gap 1), and no known architecture guarantees containment of arbitrary recursively self-improving superintelligence (Gap 10). System architecture therefore strongly favors **stateless, decomposed, verifiable tools** over monolithic persistent autonomous agents.

---

## 6. Compute Production Ownership and Rights Progression

- **Federated compute (`C1`-`C12`):** Progresses from local model adapters, unified inference interfaces, license registries, and local metering (`C1`-`C4`) through authorized remote providers, portable workload specs, and signed accounting receipts (`C5`-`C9`) to cooperative GPU nodes and multi-institution regional federations (`C10`-`C12`). Leading-edge fabs remain multi-billion-dollar industrial coalitions addressed through open ISAs (RISC-V) and procurement diversity (Gap 6).
- **Physical production (`P0`-`P9`):** Starts with an open industrial knowledge graph built from public trade, census, mineral, energy, and procurement datasets (`P0`, $5K to $50K) before financing contract networks (`P1`), repair workshops (`P2`), neighborhood fab labs (`P3`, $150K to $400K), community manufacturing (`P4`, $1M to $3M), and regional clusters (`P8`, $25M to $250M).
- **Distributed ownership:** Combines personal assets, member cooperatives (for example, an illustrative 50-member computing cooperative at $2,000 per member = $100,000 total: $70K hardware, $10K networking, $10K legal, $10K reserve), employee equity, and policy-level citizen wealth funds. Software registries integrate with real legal title and accounting audits rather than pretending database entries confer property rights (Gap 7 and Gap 9).
- **Technological rights and institutional adoption:** Advances up a ten-rung legal ladder starting immediately with technical standards, vendor exit contracts, and public procurement acceptance tests before administrative rules, state/federal statutes, or constitutional amendments. Initial public-sector pilots target bounded, high-value deployments such as a six-to-twelve-month public library or community college local-AI and education pilot ($100K to $300K).

---

## 7. Standalone-Value Sequencing (30 Days to 20 Years)

Each horizon delivers concrete, testable value independently of whether later horizons occur:

### First 30 Days (Foundation)
- Publish the fifteen-chapter architecture library, gap audit, solution-space map, and epistemic labeling policy.
- Ship Seam Machine Authorization Protocol v0.1 ([`../rule/protocol.md`](../rule/protocol.md)), JSON Schemas, and adversarial test vectors.
- Implement the local reference gateway, atomic budget ledger, hash-chained receipts, and MCP stdio proxy.
- Prove all six base security invariants in pure Lean 4 with zero-axiom CI verification.
- Build initial interactive browser demonstrations and establish first peer technical discussions.
- Illustrative non-labor cost: **$500 to $5,000**.

### First 90 Days (Technical Credibility)
- Release audited v0.1 protocol and local agent integrations with concurrency, fuzz, and differential conformance tests.
- Complete at least one qualified independent external architecture or security review and publish findings.
- Release a focused technical preprint on separating machine intelligence from operational authority.
- Launch the public research hub, criticism registry, and relationship/institutional memory workflow.
- Submit targeted research grant applications and draft one bounded public-institution pilot proposal.
- Illustrative expenditure: **$5,000 to $50,000**.

### First Year (Independent Research Program)
- Ship one to two hardened reference implementations plus at least one independent third-party implementation.
- Publish three to five focused technical papers and reproducible verification artifacts.
- Onboard 10 to 30 active external contributors and establish formal multi-maintainer governance.
- Launch one to three live institutional pilots (university lab, security team, or public library) and v0.1 of the dependency observatory.
- Illustrative operating scale: **$50,000 to $1.5M** depending on staffing and grant funding.

### Years 1 to 3 (Institutional Continuity)
- Operate a small multidisciplinary research institute (8 to 15 people, $2M to $5M/year across independent programs).
- Deploy the Open Assurance Registry, initial federated research compute pilot, and bounded defensive threat exchange.
- Launch the first member-owned computing cooperative pilot and publish industrial dependency atlases.
- Participate actively in IETF, NIST, ISO/IEC, and OpenSSF working groups.

### Years 3 to 5 (Regional Physical Implementation)
- Connect open software layers to physical productive assets across participating partners ($10M to $100M cumulative ecosystem commitments).
- Operate multiple independent regional compute facilities, community repair and fabrication labs, and documented cooperative ownership models.
- Embed portability, assurance evidence, and automated-decision appeals into public procurement standards.

### Years 5 to 10 (Broader Infrastructure Ecosystems)
- Scale federated regional compute networks, open-ISA hardware adoption, accredited international evaluation reciprocity (`S2`-`S5`), and multi-region cooperative financing.

### Years 10 to 20 (Durable Civilization-Scale Alternatives)
- Normalize independently operable intelligence, broad productive ownership, enforceable technological rights, and capture-resistant assurance infrastructure as ordinary institutions capable of surviving political and technological shocks.

---

## 8. Capital Allocation Gates and Emergency Readiness

Capital scales strictly behind demonstrated evidence:

| Spend tier | Mandatory gate before funding |
| --- | --- |
| **$1K to $10K** | Clear problem statement and measurable technical deliverable |
| **$10K to $100K** | Working prototype, automated tests, and documented implementation plan |
| **$100K to $1M** | Independent external validation and accountable operating team |
| **$1M to $10M** | Verified user/institutional demand, independent governance, and financial plan |
| **$10M to $100M** | Engineering feasibility, permits, utility capacity, contracts, and legal diligence |
| **$100M+** | Comprehensive multi-party technical, financial, regulatory, and operational audit |

### Emergency Acceleration Scenarios

An evidence-based early-warning observatory tracks ten objective indicators (capability evaluations, extended autonomous reliability, compute concentration, model access limits, labor displacement, capital income share, upstream HHI, infrastructure incidents, automated-decision complaints, and institutional concentration). If capabilities accelerate sharply or supply chains fracture, priorities compress onto ten immediate defenses (`E1`-`E10`): preserve public knowledge, replicate open archives, secure portable local inference, harden authorization boundaries, expand independent evaluations, protect privacy rights, and coordinate local resilience. Every emergency measure remains bounded by statutory authority and automatic expiration timers.

---

## 9. Explicit Deferrals

Knowing what **not** to build early protects focus, capital, and safety:

| Deferred item | Reason for deferral |
| --- | --- |
| Large hyperscale compute facility | Requires anchor demand, utility interconnects, and multi-million-dollar capital |
| Semiconductor fabrication plant | Multi-billion-dollar industrial and equipment dependencies |
| Fully autonomous factory | Demands mature industrial processes and certified physical safety engineering |
| Universal global identity registry | Creates unacceptable surveillance and centralized control hazards |
| Custom cryptocurrency or token | Unnecessary for capability authorization, ledgers, or cooperatives |
| Novel cryptographic primitives | Established standards (Ed25519, SHA-256, TLS) carry far lower defect risk |
| Universal government software platform | Premature institutional scope with high procurement failure risk |
| Immediate constitutional amendment campaign | Requires years of technical, contractual, and statutory groundwork first |
| Large permanent nonprofit bureaucracy | Overhead drains early engineering before recurring funding exists |
| Frontier pretraining run | Extreme capital cost and narrow technical return relative to assurance protocols |
| Centralized global AI safety controller | Directly violates distributed authority and anti-capture invariants |
| Mass political influence campaign | Diverts engineering capacity and invites ideological capture |

---

## 10. Continuation Gates and Unresolved Limits

Every active project tracks explicit acceptance criteria, budgets, and review dates through a shared `MasterProject` record and is evaluated periodically against eight continuation rules:

| Observed outcome | Mandatory action |
| --- | --- |
| Strong evidence of real-world usefulness | Continue and expand cautiously |
| Promising yet inconclusive evidence | Run one bounded follow-up evaluation |
| Identifiable technical defect | Fix root cause, add regression tests, and retest |
| Weak institutional or builder demand | Reduce scope or redirect resources |
| Unsustainable operating economics | Restructure or shut down cleanly |
| Unacceptable safety or security risk | Suspend deployment immediately |
| Serious governance or capture failure | Trigger independent investigation and remediation |
| Superior independent external alternative exists | Adopt or interoperate with the external project |

The objective is durable technological sovereignty, never preserving every item originally sketched in a plan. Eleven fundamental tensions remain open problems monitored honestly across every release: general superintelligence containment, model-to-hardware verification gaps, open-weight dual-use boundaries, fab/energy capital concentration, uncertain labor transition timing, cooperative capitalization limits, physical permitting constraints, political opposition, geopolitical defection, perpetual anti-capture vigilance, and constrained maintainer attention.
