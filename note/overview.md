# Architecture Overview

A single-sitting synthesis of the complete Seam architecture for safe, decentralized AI infrastructure and technological sovereignty.

## 1. Why the standard deadlock fails

Public debate about advanced AI routinely collapses into two fragile poles:

- **Private lab containment.** A few corporations keep the strongest models private while running them internally across science, software, and operations. As automated labor matures, the economic incentive to share capability with the public diminishes, concentrating scientific, economic, and political leverage in a handful of actors.
- **Global slowdown or pause.** Rival states and commercial labs face overwhelming strategic incentives to continue training. Algorithmic efficiency lowers the hardware footprint required for strong models every year, scientific foundations are already globally distributed, and hidden training runs are extraordinarily difficult to verify. Broad pauses also stall defensive tools and entrench incumbents through regulatory capture.

Both poles fail for the same structural reason: they treat **who possesses intelligence** as the primary control variable rather than **how authority, verification, ownership, and defense are architected**.

AI safety is not one monolith. It decomposes into twelve distinct engineering and governance problems:

| Risk class | Structural response |
| --- | --- |
| Corporate monopolization | Open replaceable stacks, portability, distributed ownership, antitrust |
| State authoritarianism | Decentralization, cryptographic privacy, enforceable technological rights |
| Autonomous or misaligned AI actions | External capability gateways, isolated execution, hard budgets, independent oversight |
| Malicious human use | Faster software defense, target hardening, physical choke points (e.g. DNA synthesis screening) |
| AI deception and corner-cutting | Independent verification, zero-axiom proof audits, adversarial red-teaming |
| Uncontrolled self-replication | Atomic resource quotas, non-escalating delegation, network/execution boundaries |
| Economic displacement | Broad ownership of automated capital and productive infrastructure |
| Critical infrastructure failure | Compartmentalization, redundancy, formal verification, fail-safe recovery |
| Scientific and engineering errors | Formal verification, reproducible artifacts, independent replication |
| Military escalation | Tiered international verification and narrow restrictions on autonomous weapons |
| Catastrophic biological harm | Physical lab controls, nucleic-acid synthesis screening, rapid defensive biotech |
| Loss of human autonomy | Locally operable AI, right to repair/modify, credible exit from every operator |

## 2. The base strategy: five distributed power axes

Solving only one dimension (for example, home-trainable models) leaves the remaining four concentrated. The architecture addresses five interlocking forms of technological power:

| Power axis | Failure mode if concentrated | Structural answer |
| --- | --- | --- |
| **Intellectual** | A few labs monopolize discovery and reasoning | Open intelligence commons, verifiable research hubs |
| **Computational** | Cloud hyperscalers gate who can run or train | Federated compute across five scales (workstation to national center) |
| **Productive** | Automated factories lock out local communities | Open industrial knowledge graphs and modular community fabrication |
| **Economic** | Automated capital strips bargaining power from workers | Broad capital ownership (three-compartment equity + cooperatives) |
| **Institutional** | Safety agencies or standards bodies get captured | Separated roles, credible exit, rotating audits, enforceable rights |

## 3. Twenty architectural invariants

Every technical and institutional design answers to twenty invariants, split strictly between **formalizable properties** (enforced by code and proofs) and **institutional properties** (enforced by law, governance, and exit).

### Formalizable invariants (code and Lean 4 kernel)
- **I02 Authority separation:** Intelligence proposes actions and holds zero direct execution keys.
- **I03 Explicit authorization:** Every consequential action requires a signed, scoped, unexpired capability.
- **I04 Authority conservation:** Delegated sub-agents can only narrow scope, verbs, and expiration, never widen them.
- **I05 Resource conservation:** Across any tree of parent and child agents, `committed + reserved + available = root_budget` holds atomically.
- **I06 Independent verification:** Separate verifiers, zero-axiom proof audits, and tamper-evident receipts check outcomes outside the acting model.
- **I08 Portability & I13 Interoperability:** Models, prompts, data, and workloads migrate cleanly across providers.
- **I10 Privacy:** Personal activity remains strictly partitioned from public institutional accountability ledgers.

### Institutional invariants (governance, law, and credible exit)
- **I01 Human autonomy & I12 Productive participation:** Individuals retain operational control over their own machines and livelihoods.
- **I07 Contestability & I19 Correctability:** Consequential decisions carry formal appeals and public correction trails.
- **I09 Credible exit:** Users and communities can leave any operator, cloud, or consortium without losing data or capability.
- **I11 Distributed control & I18 Resilience:** Failure or corruption in one compartment cannot cascade across the whole system.
- **I14 Scientific freedom & I15 Proportionality:** Restrictions apply narrowly to verified catastrophic risks with documented evidence.
- **I16 Institutional accountability, I17 Emergency limitation & I20 Continuity:** Transparent budgets, funding caps, rotating independent audits, automatic emergency sunsets, and founder-independent succession.

## 4. The five interlocking technical and institutional layers

### Layer 1: Universal Agent Security (Seam flagship kernel)
Enforcement moves outside model weights into **five separated roles**:

```text
[1. Intelligence]  proposes action (no keys, no direct syscalls)
        |
        v
[2. Identity]      federated principal -> agent -> instance -> session -> request
        |
        v
[3. Authorization] checks CapabilityGrant + atomic BudgetLedger + ApprovalToken
        |
        v
[4. Execution]     isolated sandbox runs approved tool, cannot widen own scope
        |
        v
[5. Oversight]     emits hash-chained EvidenceRecord, triggers instant revocation
```

Three universal data primitives (`ResourceAmount`, `CapabilityGrant`, `EvidenceRecord`) drive a ten-step execution lifecycle reused across software agents, compute networks, and physical controllers.

### Layer 2: Distributed Technological Immune System
Ten replaceable defensive layers (prevention, observation, detection, verification, communication, coordination, containment, recovery, adaptation, governance) run across independent local operators, sector response teams, labs, and courts.

Its non-negotiable safeguard is **separating detection from enforcement**: shared threat telemetry never becomes an automatic global blacklist or censorship engine. Every intervention obeys anti-autoimmune rules (local sovereignty, evidence first, proportionality, automatic expiration, contestability).

### Layer 3: Open Intelligence and Federated Compute
A twelve-layer replaceable stack preserves credible exit from physical power through models and applications. To confront the honest tension between open weights and catastrophic biological/cyber uplift, models follow risk-tiered release (`R0`–`R5`), pairing broad open release for general intelligence with physical supply-chain screening and multi-operator public-interest stewardship for verified extreme dual-use thresholds.

Compute federates across five physical scales (workstation, household node, community lab, regional center, national facility), distinguishing honestly between **inference and small-model training** (decentralizable today) and **frontier pretraining and leading-edge chip fabs** (requiring long-term industrial and open-ISA strategy).

### Layer 4: Formal Assurance and Technological Rights
Critical software moves up an explicit maturity ladder (`V0`–`V8`) per property inside a content-addressed **Open Assurance Registry** linking specs, proof artifacts, `#print axioms` audits, differential conformance traces, and deployment digests so proofs never drift silently across versions.

Technological rights operate simultaneously as legal duties, architectural defaults (local execution, encryption, open export), and material alternatives, pursued first through open technical standards, contracts, and public procurement acceptance tests rather than waiting on constitutional amendments.

### Layer 5: Broad Ownership, Physical Production, and Anti-Capture Governance
- **Ownership:** Separates subsistence stabilization (cash transfers) from true economic sovereignty (three-compartment ownership: liquid savings, protected productive capital, and nontransferable collective capital claims, alongside worker/community cooperatives).
- **Physical production:** Maps industrial bills of materials and bottlenecks in an open knowledge graph first, then builds five-scale resilient manufacturing without pretending local workshops replace semiconductor fabs.
- **Anti-capture institutions:** Treats institutional corruption as an adversarial security threat model, prioritizing **exit and forkability** alongside role separation, donor concentration caps, hash-chained public expenditure logs, twelve parallel government adoption pathways, and tiered international cooperation (`S0`–`S8`).

## 5. Standalone-value sequencing

Every early project must deliver immediate practical utility before any downstream layer exists:

1. **First (Days 1–90):** Open machine authorization protocol (`rule/protocol.md`), zero-dependency local gateway (`code/`), pure Lean 4 formal kernel (`code/proof/`), differential conformance tests, and public architecture library (`note/`).
2. **Next (Months 3–12):** Open Assurance Registry, public-sector procurement acceptance tests, local agent/MCP ecosystem integrations, and independent peer working groups.
3. **Later (Years 1–20):** Federated compute cooperatives, regional modular manufacturing, cooperative ownership pilots, statutory modules, and international accredited evaluation reciprocity.

For the exact places where naive versions of this blueprint break and how each gap is fixed, read [gaps-and-fixes.md](gaps-and-fixes.md). For the full comparison of alternative strategies at every layer, read [solution-space.md](solution-space.md).
