# Solution Space Map

A comprehensive, neutral map of the candidate strategies, systems, and architectures proposed to govern advanced AI and distribute technological power. Every candidate is evaluated on the same operational dimensions so readers can compare tradeoffs honestly rather than committing to one ideology.

## Evaluation Criteria

Every candidate across the layers below is scored against six structural questions:

1. **Enforceability:** Can it actually hold under competitive pressure without assuming universal goodwill?
2. **Capture resistance:** Does it survive if one company, donor, or government turns adversarial?
3. **Proliferation risk:** Does it worsen or constrain catastrophic misuse (bio, cyber, infrastructure)?
4. **Concentration risk:** Does it decentralize or centralize economic and political leverage?
5. **Standalone value:** Is it useful today even if the rest of the world does not adopt it?
6. **Primary failure mode:** How does this approach break in practice?

---

## 1. Macro AI Governance Strategies

| Candidate | Enforceability | Capture resistance | Proliferation risk | Concentration risk | Standalone value | Primary failure mode |
| --- | --- | --- | --- | --- | --- | --- |
| **Global pause / compute freeze** | Very low (secret runs, efficiency gains) | Low (regulatory capture by incumbents) | Low if enforced, fails asymmetrically | Very high (locks in current leaders) | None (requires global unanimity) | Asymmetric compliance: responsible actors stop while rivals keep building |
| **Private lab containment ("responsible scaling")** | Moderate internally, zero on rivals | Very low (commercial + state pressure) | Low short-term, leaks over time | Extreme (singleton monopoly) | High for the lab | Economic incentive to share disappears once automation matures |
| **Unrestricted open-weight maximalism** | High (easy to release) | Very high | High on offense-dominant bio/cyber | Low on weights, still high on fabs/energy | High | Irreversible release of narrow catastrophic capabilities with no recall |
| **International single regulator (IAEA-for-AI)** | Low without superpower treaty | Low (veto gridlock or superpower capture) | Moderate | High (centralized licensing choke point) | Low (years to ratify) | Geopolitical deadlock or global licensing monopoly |
| **Defensive acceleration + technological sovereignty (Seam baseline)** | High on defender boundaries, partial on attacker hardware | High (exit + separated roles + open specs) | Managed via target defense + physical screening + narrow R4/R5 thresholds | Low across all 5 axes | High (each component useful on Day 1) | Coordination overhead; open-weight vs bio/cyber boundary remains hard |

---

## 2. Agent Safety and Execution Control

| Candidate | Mechanism | Where it works | Where it breaks | Status in Seam |
| --- | --- | --- | --- | --- |
| **RLHF / Constitutional alignment alone** | Train model weights to refuse harmful actions | Default benign consumer UX | Fails against fine-tuning, jailbreaks, prompt injection, or unrestricted local models | Useful inner layer, never trusted as a security boundary |
| **Prompt-level guardrails / LLM judges** | Second model inspects prompts/outputs | Catching obvious toxic text or policy drift | Vulnerable to adversarial prompts and latency/cost overhead; probabilistic, not deterministic | Optional advisory signal only |
| **Coarse RBAC / static API keys** | Assign broad roles (`admin`, `developer`) to agents | Simple enterprise setups | Massive blast radius; subagents inherit full parent keys; no atomic budget control | Replaced by attenuated capabilities |
| **OS / microVM sandboxing alone (Docker, Firecracker, gVisor)** | Isolate filesystem, syscalls, and memory | Containing local code execution | Does not govern *authorized* API calls, spending budgets, delegation trees, or parameter-bound approvals | Essential Layer 4 execution substrate underneath Seam |
| **Capability-bounded external gateway + formal proofs (Seam)** | Signed single-task permits, subagent attenuation, atomic budget ledger, param-bound approvals, Lean 4 invariants, hash-chained receipts | Every defender-owned machine, repo, API, and workflow | Does not run on an attacker's private GPU cluster; relies on underlying OS/hardware integrity | **Flagship MVP (`code/` + `code/proof/`)** |
| **Hardware-enforced enclaves & capability CPUs (CHERI, TEEs)** | Memory/capability bounds enforced in silicon | Closing OS/runtime bypasses | Long hardware adoption cycle; side-channel vulnerabilities in current TEEs | Downstream hardening target (`V7–V8`) |

---

## 3. Model Access and Release Governance

| Candidate | Description | Strengths | Weaknesses | Recommended Role |
| --- | --- | --- | --- | --- |
| **Full open source (weights + data + training code)** | Apache-2.0 / MIT public release | Maximum auditability, reproducibility, anti-monopoly | Irreversible; hard to verify clean data rights or retract dangerous bio/cyber uplift | Default for `R0–R2` general intelligence and defensive models |
| **Open weights with usage license** | Public weights with contractual restrictions | Easy distribution | Legally unenforceable against bad actors; creates compliance friction for honest builders | Avoid pretending licenses stop malicious actors |
| **API-only proprietary access** | Commercial cloud endpoints | Easy revocation and monitoring | Total lock-in, surveillance risk, arbitrary pricing/deplatforming | Acceptable for commercial apps, unacceptable as civilization's sole substrate |
| **Multi-operator public-interest governed access** | Nonprofit/consortium stewardship with multiple independent operators, accredited evals, published criteria, appeals, and equal limits on lab staff | Avoids single-company monopoly while gating genuine catastrophic uplift | Operational complexity; hard to keep eligibility fair and non-captured | Candidate bridge for verified `R4–R5` extreme dual-use thresholds |
| **Physical bottleneck screening (bio/fab)** | Mandatory screening at DNA synthesis providers, dangerous reagents, and physical actuators | Works *even if* model weights are completely open or leaked | Only applies where physical choke points exist (works well for bio, weaker for pure software cyber) | Essential complement to open intelligence |

---

## 4. Compute Infrastructure Candidates

| Candidate | Target workload | Capital scale | Decentralization potential | Practical reality |
| --- | --- | --- | --- | --- |
| **Personal workstations & home nodes (Apple Silicon, consumer GPUs)** | Local inference, coding agents, LoRA fine-tuning, small models | $2k–$15k | Very high | Ready now; drives individual sovereignty |
| **Community labs & municipal/library nodes** | Shared regional inference, local research, education | $50k–$500k | High | Viable via grants, municipal pilots, and member dues |
| **Regional compute cooperatives (rural electric co-op model)** | Mid-scale training, enterprise/science workloads | $5M–$100M | Moderate to high | Needs real anchor demand, utility interconnects, and experienced operators |
| **Federated portable cloud protocol** | Workload scheduling across heterogeneous independent providers | Software-first | High | Eliminates hyperscaler lock-in immediately via portability acceptance tests |
| **Open-ISA hardware (RISC-V accelerators, open interconnects)** | Breaking CUDA/proprietary silicon lock-in | $100M–$1B+ | Long-term structural | Multi-year industrial coalition work; essential for decade-scale independence |
| **Public national research compute (NAIRR-class)** | Academic and public-interest frontier training | $1B+ | Institutional | Necessary public counterweight to hyperscalers, subject to political appropriations |

---

## 5. Economic Transition and Post-Labor Ownership Candidates

| Candidate | Mechanism | Solves subsistence? | Solves power/leverage? | Political/economic friction |
| --- | --- | --- | --- | --- |
| **Cash UBI alone** | Unconditional monthly cash stipend | Partially | No (recipients remain dependent on whoever owns capital and sets fiscal policy) | High fiscal cost; inflation and political revocation risk |
| **Worker & member cooperatives** | Direct member equity in compute, energy, fabrication, and service firms | For members | Yes (direct governance and surplus ownership) | Harder to capitalize quickly; governance overhead |
| **Open-source productive stack (software + robotics + blueprints)** | Drive cost of productive capital toward raw material cost | Indirectly | Yes (lowers barrier to independent production) | Physical materials, land, and energy still cost money |
| **Sovereign / Citizen Wealth Fund (Universal Basic Capital)** | Broad citizen-owned diversified equity fund paying dividends (Alaska/Norway model) | Yes at scale | Partially (financial ownership without operational control unless voting rights pass through) | Requires initial capitalization mechanism (land/resource/IP/automation capture) |
| **Three-compartment personal capital** | Separate liquid savings, protected productive assets, and nontransferable collective capital claims | Yes | Strong (prevents predatory reconcentration) | Requires statutory framework for protected asset tiers |
| **Strict antitrust + mandatory interoperability** | Prevent winner-take-all data/platform rents | Indirectly | Moderate (keeps markets competitive for small firms) | Enforceable under existing competition law today |

---

## 6. Software & Formal Assurance Candidates

| Candidate | Cost | Strength of guarantee | Limitations | Best fit |
| --- | --- | --- | --- | --- |
| **Unit + property + fuzz testing** | Low | Catches common regressions and edge cases | Cannot prove absence of rare state-machine bugs | Every component (baseline `V1–V2`) |
| **Static type systems + memory-safe languages (Rust, Term)** | Low–moderate | Eliminates whole classes of memory and type errors | Does not prove domain invariants (like budget conservation) | Runtime engines and proxies (`V2–V3`) |
| **Model checking (TLA+, Alloy)** | Moderate | Exhaustively checks bounded concurrency and protocol races | State-space explosion; model can drift from code | Distributed protocols and concurrent ledgers (`V4`) |
| **Interactive theorem proving (Lean 4, Rocq/Coq) + zero-axiom audit** | Moderate–high | Machine-checked mathematical proof over unbounded states | Model-to-code gap unless paired with differential testing or extraction | Small critical security kernels like Seam (`V5–V6`) |
| **Verified microkernels & compilers (seL4, CompCert)** | Very high | End-to-end binary-level assurance | High engineering cost; narrow hardware support | Critical infrastructure, grids, medical, avionics (`V7–V8`) |

---

## 7. Institutional & International Adoption Pathways

| Pathway | Time to first impact | Blame/capture risk | Leverage |
| --- | --- | --- | --- |
| **Open specs + reference code + adversarial test suites** | Weeks | Very low | Sets de facto technical defaults before legislation exists |
| **Public procurement acceptance tests (city, state, federal RFPs)** | 6–18 months | Low–moderate | Uses existing public spending power without needing new laws |
| **Standards bodies & working groups (IETF, NIST, OpenSSF, Linux Foundation)** | 1–3 years | Moderate (corporate representation) | Drives industry-wide adoption and interoperability |
| **State pilots & administrative rulemaking** | 1–3 years | Moderate | Faster iteration than Congress; creates live proof points |
| **Modular federal statutes** | 3–7 years | High (lobbying/capture) | Strongest legal remedies once technical standards are proven |
| **Tiered international reciprocity (`S0–S8`: shared eval schemas -> accredited labs)** | 2–10 years | Moderate–high | Avoids waiting for impossible US–China grand bargains |
