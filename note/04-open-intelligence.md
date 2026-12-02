# 04 Open Intelligence Commons

Advanced artificial intelligence is becoming a general-purpose substrate for scientific research, software engineering, medicine, law, education, and physical automation. If access to that substrate remains a revocable commercial service or a state-controlled utility, institutional control over intelligence becomes deeper than control over conventional software. A provider does not need to acquire downstream industries when it sits inside their daily reasoning loop.

This chapter specifies an architecture for an **open intelligence commons**: a federated ecosystem of models, datasets, evaluation bodies, portable inference protocols, and independent stewardship structures. It directly addresses **Gap 2** in [gaps-and-fixes.md](gaps-and-fixes.md) by replacing slogan-level openness with an explicit offense-vs-defense asymmetry test, separating irreversible weight release from multi-operator governed stewardship where catastrophic misuse thresholds are verified.

---

## Four Structural Trajectories

Every AI governance regime converges toward one of four macroscopic configurations:

| Trajectory | Ownership and access | Failure mode |
| --- | --- | --- |
| **Corporate monopoly** | Private labs hold frontier models behind revocable APIs | Pricing rent, arbitrary deplatforming, unilateral policy control |
| **Government monopoly** | Public agencies centrally license and gate all compute and models | Political surveillance, ideological filtering, bureaucratic stagnation |
| **Uncontrolled proliferation** | All weights and tools release unconditionally with zero triage | Offense-dominant biological or cyber exploitation with no recall path |
| **Federated intelligence commons** | Independent ownership, portable protocols, open general models, tiered high-risk stewardship | Coordination overhead and hard dual-use boundary disputes |

The federated commons aims to preserve **credible exit** across every layer while refusing to pretend that model licenses or community norms stop determined adversaries on private hardware.

---

## Twelve-Layer Replaceable Stack

An intelligence commons fails if it is built as one nonprofit competitor to commercial frontier labs. That design simply recreates single-institution vulnerability under a different tax status. Instead, the architecture decomposes intelligence infrastructure into twelve independently replaceable layers:

```text
+------------------------------------------------------------------------+
| 12. Individual Sovereignty   Personal AI, private memory, user control |
| 11. Application Ecosystem    Science, code, medicine, education tools  |
| 10. Agent Infrastructure     Keel gateways, bounded capabilities       |
|  9. Inference Network        Local, cooperative, public, commercial    |
|  8. Model Distribution       Signed registries, mirrors, portability   |
|  7. Safety Evaluation        Independent evals, red teams, governance  |
|  6. Model Development        Pretraining, post-training, efficiency    |
|  5. Research Coordination    Open experiments, replication registries  |
|  4. Knowledge Commons        Rights-verified corpora, structured data  |
|  3. Computing Infrastructure Personal nodes, co-op clusters, public HPC|
|  2. Physical Infrastructure  Energy, cooling, fiber, hardware supply   |
|  1. Legal and Economic Base  Licenses, charters, financing, exit rights|
+------------------------------------------------------------------------+
```

### Replaceability Invariants

- If a model developer shuts down or pivots to closed access, downstream applications switch providers with zero data loss.
- If an inference operator raises prices or alters terms, workloads migrate through a shared request protocol.
- If a research consortium becomes captured, its signed artifacts, mirrors, and datasets remain usable by independent teams.
- If an evaluation body loses credibility, downstream registries accept attestations from competing accredited evaluators.

### Individual Sovereignty Targets

| Resource | Required condition |
| --- | --- |
| Personal intelligence | Locally executable on user hardware or reachable via competing hosts |
| Personal information | Encrypted under user-controlled keys |
| Long-term AI memory | Exportable in documented open schemas with full provenance |
| Model access | Interchangeable across multiple independent providers |
| Workflows and agents | Portable between compatible runtimes without rewrite |
| Safety controls | Enforced outside the model by inspectable external gateways |
| Provider relationships | Voluntary, contractually revocable, and practically replaceable |

Credible exit requires practical migration tooling and low switching costs, alongside formal legal rights.

---

## Levels of Technological Independence

Calling a downloadable checkpoint "open source" conflates radically different levels of independence. Downloading weights allows local inference, yet still leaves downstream communities unable to inspect training data rights, debug systematic failures, or reproduce improved generations.

| Level | Artifact availability | Practical independence |
| --- | --- | --- |
| **L0** | Proprietary remote API | Very low (revocable access, opaque changes) |
| **L1** | Locally executable compiled binary | Limited (offline execution, opaque internals) |
| **L2** | Downloadable model weights | Moderate (local execution and fine-tuning) |
| **L3** | Weights and full architecture specification | Stronger (portable across runtimes) |
| **L4** | Weights, architecture, training and inference code | High (modifiable training pipeline) |
| **L5** | Full code, reproducible data documentation, configs | Very high (auditable provenance and recipe) |
| **L6** | Independently verified third-party reproduction | Strongest operational evidence |

The Open Source Initiative Open Source AI Definition 1.0 aligns roughly with **L4–L5**, requiring freedoms to use, study, modify, and redistribute supported by parameters, code, and sufficient data information. Precedents such as OLMo, Pythia, T5, and LLM360 show that transparent recipes are technically achievable.

### Standard Release Package

Every unrestricted commons model ships with a reproducible bundle:

```text
model-release/
  LICENSE
  MODEL_CARD.md
  TRAINING_REPORT.md
  EVALUATION_REPORT.md
  SAFETY_REPORT.md
  architecture/          # Formal layer specs and reference implementation
  tokenizer/             # Vocabulary, merge rules, normalization tests
  weights/               # Safetensors shards + quantization calibration
  training/              # Configs, optimizer schedules, data pipeline code
  datasets/              # Manifests, provenance, rights status, filters
  reproducibility/       # Lockfiles, container digests, hardware specs
  verification/          # SHA-256 checksums, detached signatures, eval logs
```

Because distributed floating-point reductions and hardware kernels introduce small numerical drift, reproduction standards evaluate architectural equivalence, loss-curve trajectories, and statistically bounded benchmark variance rather than requiring bitwise identity.

---

## Honest Asset Classification and Licensing

Open-source licensing preserves public availability for code and artifacts already distributed, yet licensing alone cannot solve patent exposure, privacy obligations, or adversarial misuse.

### Asset-by-Asset Legal Separation

| Asset | Candidate license or arrangement | Key caveat |
| --- | --- | --- |
| Application and protocol code | MIT, Apache-2.0, GPLv3 | Apache-2.0 and GPLv3 include explicit patent grants |
| Network service software | Apache-2.0, AGPLv3 | AGPLv3 adds network-use reciprocity |
| Unrestricted model weights | Permissive open-source or open-weight terms | Cannot be recalled once distributed |
| Research papers and specs | CC BY 4.0 | Does not cover software patents |
| Original curated datasets | CC0, CC BY, ODC-By | Requires verified upstream rights clearance |
| Trademarks and certification marks | Separate trademark stewardship policy | Prevents misleading safety-certification claims |

### Five Access Classifications

Never label a restricted model "open source" to disguise centralized gatekeeping. Use explicit classifications:

| Classification | Distribution rule |
| --- | --- |
| **Open source** | Unrestricted freedoms aligned with established open-source definitions |
| **Open weights** | Publicly downloadable weights governed by separately reviewed terms |
| **Source available** | Inspectable code or parameters carrying field-of-use or commercial limits |
| **Governed-access research** | Multi-operator controlled access under published eligibility and review |
| **Proprietary** | Single-owner commercial distribution |

**Gap 2 structural rule:** Usage-restricted open-weight licenses ("Responsible AI Licenses" banning malicious uses) provide zero technical defense against adversaries running weights on private GPUs. Honest operators face legal compliance friction while attackers ignore license text. Either an artifact is safe enough for unrestricted distribution, or it requires controlled access backed by real technical and physical safeguards.

---

## Rights-Aware Knowledge Commons

Model architectures churn rapidly while clean, legally verified, multilingual knowledge corpora endure across decades. A public intelligence ecosystem must reject the assumption that mass surveillance or unverified scraping is required to train capable systems.

### Ten-Tier Data Acquisition Hierarchy

| Priority | Source category | Required treatment |
| --- | --- | --- |
| 1 | Verified public-domain works | Ingest with jurisdiction and edition proof |
| 2 | CC0 releases | Verify distributor authority and provenance |
| 3 | Permissively licensed works | Track attribution and share-alike obligations |
| 4 | Public government records | Confirm statutory public-domain status by jurisdiction |
| 5 | Direct contributor grants | Execute explicit training and redistribution agreements |
| 6 | Academic research corpora | Audit upstream collection agreements |
| 7 | Commercially licensed corpora | Negotiate explicit training and derivative rights |
| 8 | General copyrighted web text | Require jurisdiction-specific legal analysis before ingestion |
| 9 | Private personal information | Exclude unless explicitly authorized and legally compliant |
| 10 | Illicitly obtained material | Strictly exclude |

Historical public-domain texts frequently carry modern copyrighted translations, annotations, or critical apparatus. Every source entry therefore carries machine-readable legal metadata, and unknown rights default to `training_allowed: false`:

```json
{
  "source_id": "corpus_00482",
  "title": "Historical Scientific Archive Volume IV",
  "publisher": "Public Digital Archive",
  "rights": {
    "classification": "public_domain",
    "jurisdiction": "US",
    "review_status": "verified",
    "training_allowed": true,
    "redistribution_allowed": true
  },
  "provenance": {
    "acquired_at": "2026-12-01",
    "source_version": "2026-01",
    "content_digest": "sha256:9f86d081884c7d659a2feaa0c55ad015"
  },
  "privacy_status": "reviewed_no_pii"
}
```

### Six Segregated Data Environments

Sensitive records must be isolated by separate credentials, encryption keys, and infrastructure boundaries rather than directory permissions:

| Environment | Contents | Access boundary |
| --- | --- | --- |
| **Public** | Verified redistributable corpora | Broad public mirror access |
| **Licensed** | Contractually licensed datasets | Scoped to authorized training runs |
| **Restricted** | Approved sensitive research data | Audited isolated enclaves |
| **Personal** | User documents and AI memory | User-controlled storage and keys |
| **Quarantine** | Unreviewed incoming material | Automated scanners and legal reviewers |
| **Evaluation** | Held-out benchmark and safety suites | Independent evaluators only (anti-contamination) |

**Honest withdrawal limit:** Removing a document from future corpus manifests is straightforward. Proving that all statistical influence of a document has been erased from already-trained weights remains technically unsolved. Contributor agreements must never promise guaranteed post-hoc weight unlearning.

---

## Training Economics and Local Modularity

Open collaboration lowers software coordination costs without removing the physics of accelerators, high-bandwidth interconnects, power, and cooling.

### Frontier Training Cost Structure

An illustrative mid-scale independent training program (1,024 rented accelerators at $3.00/accelerator-hour for 60 continuous days) breaks down as follows:

| Expense category | Illustrative cost | Notes |
| --- | --- | --- |
| Primary training compute | $4,423,680 | 1,024 accelerators x 1,440 hours x $3.00 |
| Experimental and failed runs (30%) | $1,327,104 | Architecture ablations, restarts, data sweeps |
| Program overhead (25%) | $1,437,696 | Engineers, storage, post-training, legal, safety evals |
| **Illustrative program total** | **$7,188,480** | Hypothetical planning model, excludes frontier 100K-GPU scale |

### Investment Ladder and Realistic Strategy

| Program tier | Illustrative budget | Strategic focus |
| --- | --- | --- |
| Local experimentation | $1K-$20K | Quantized inference, adapters, eval reproduction |
| Specialized model research | $20K-$250K | Domain models, retrieval, formal verification tools |
| Shared research laboratory | $250K-$5M | Mid-size open training, datasets, safety harnesses |
| Independent foundation program | $5M-$50M | Competitive open base models and open recipes |
| Large research consortium | $50M-$500M+ | Frontier-class open or governed research runs |

Rather than trying to beat hyperscale commercial labs on every general benchmark from day one, an open commons builds durable leverage through **high-efficiency local execution, verifiable retrieval, modular specialization, and portable inference**.

### Local Model Feasibility

Approximate weight memory scales as `M = (P * b) / 8`, where `P` is parameter count and `b` is bits per parameter (actual runtime RAM must add 25%-40% for KV cache, activations, and runtime buffers):

| Parameter count | 4-bit weights | 16-bit weights | Typical deployment tier |
| --- | --- | --- | --- |
| 3B | 1.5 GB | 6 GB | Laptop or phone |
| 8B | 4 GB | 16 GB | Standard workstation |
| 14B | 7 GB | 28 GB | Workstation with 32 GB RAM |
| 32B | 16 GB | 64 GB | High-memory workstation (48-64 GB) |
| 70B | 35 GB | 140 GB | Dedicated home server or small co-op node |
| 120B | 60 GB | 240 GB | Multi-accelerator community node |

Geographically dispersed household hardware excels at inference, data preprocessing, independent evaluation, and fine-tuning. Communication-intensive pretraining still requires tightly coupled local cluster interconnects, detailed further in [05-distributed-compute.md](05-distributed-compute.md).

---

## Independent Evaluation and Verification Scope

Safety assertions from a model developer are marketing claims until independently replicated. Evaluation must operate as a public scientific discipline aligned with frameworks such as the NIST AI Risk Management Framework while remaining organizationally independent from model labs.

### Evaluation Pipeline

```text
Signed Model Digest -> Isolated Eval Harness -> Independent Test Suite
  -> Controlled Execution -> Signed Observation Log -> Statistical Audit
  -> Third-Party Replication -> Tiered Release Recommendation
```

Evaluators must separate **capability**, **reliability**, and **deployment safety**:
- High refusal rates do not establish safety if fine-tuning or prompt framing strips refusals in minutes.
- Strong coding benchmarks do not establish reliability under administrative permissions.
- Formal verification (Lean 4, TLA+) delivers strong mathematical guarantees for surrounding authorization, quota, and isolation software (`code/proof/`), while **never** proving semantic safety of learned neural weights. Public documentation must state this boundary plainly.

---

## Risk-Tiered Release Governance (R0-R5)

Releasing weights publicly is a **one-way door**. Once checkpoints propagate across mirrors, no organization can revoke copies or enforce behavioral guardrails on attacker-owned GPUs (Gap 1 and Gap 2). At the same time, keeping frontier intelligence permanently closed inside commercial labs produces unaccountable monopolies and disarms defenders.

### The Offense-vs-Defense Asymmetry Test

Before choosing unrestricted weight release versus governed access, independent evaluators score a candidate model on whether broad access favors defenders or attackers:

1. **Defense-dominant or symmetric capabilities** (general reasoning, software engineering, scientific literature synthesis, defensive network analysis): broad open release (`R0`-`R2`) strengthens hospitals, small firms, universities, and open-source maintainers faster than withholding helps.
2. **Offense-dominant catastrophic capabilities** (reproducible uplift for designing biological or chemical weapons, or autonomous zero-day exploitation chains where finding and weaponizing a vulnerability takes minutes while patching hospitals, power grids, and legacy OT/PLCs takes weeks to months and attackers diff published patches in seconds to generate N-day exploits): irreversible weight release creates permanent asymmetric risk. Durable cyber defense cannot rely on "patch faster" alone. It requires **structural exploit-class elimination** (memory-safe languages and formal verification for internet-facing parsers and critical gateways, default-deny micro-segmentation with short-lived credentials, and automated eBPF/WAF virtual patching during patch windows) alongside keeping autonomous end-to-end exploit-chaining weights below unrestricted release.

### R0-R5 Release Governance Matrix

The `R0-R5` risk scale increases monotonically from immediate open release (`R0`) to mandatory halt (`R5`) and aligns identically with [10-frontier-safety.md](10-frontier-safety.md) (distinct from the `I0-I5` international incident-severity scale in [13-international.md](13-international.md)):

| Tier | Verified capability profile | Release posture | Required safeguards |
| --- | --- | --- | --- |
| **R0** | Narrow utility, small educational, or legacy-equivalent models | Immediate open source | Standard manifest, license audit, checksums |
| **R1** | General reasoning, coding, scientific, and defensive models below uplift thresholds | Open release with standard docs and evals | Independent benchmark report, model card, safety documentation |
| **R2** | High-capability agentic or dual-use coding models with manageable deployment risk | Open release after independent capability audit | Independent pre-release capability audit, reference Keel capability gateway specs, hardened target advisories |
| **R3** | Frontier capabilities near red-team lift boundaries | Staged conditional release with physical and defensive mitigations | Time-boxed external red-teaming (30-90 days), staged rollout, verified physical and defensive mitigations before wider release |
| **R4** | Verified material uplift in narrow offense-dominant bio/chem or cyber chains | Multi-institution governed access | M-of-N public-interest governance strictly decoupled from physical weight custody inside minimal SL4/SL5 air-gapped HSM-sharded enclaves (never university clusters), metered inference-only APIs, equal internal staff limits, appeals, scheduled reconsideration |
| **R5** | Verified catastrophic autonomy or weapons uplift with no working technical or physical mitigation | Mandatory halt and non-deployment | Mandatory halt on weight release and deployment, multi-institution oversight, investment in physical bottlenecks |

### Anti-Monopoly Rules for Governed Tiers (R4-R5)

When reproducible uplift evidence justifies temporary or ongoing weight restriction, the governance regime must prevent safety claims from hardening into a private cartel:

1. **Decoupled governance and physical custody:** Multi-operator stewardship strictly decouples multi-institution **M-of-N governance** (approval keys, eligibility decisions, and oversight shared across independent public-interest institutions) from **physical weight custody**. Storing raw `R4` weights across `N` distributed university clusters multiplies Tier-1 nation-state espionage targets (`N` academic networks equal `N` chances to steal a 200 GB checkpoint). Physical weight shards therefore reside exclusively inside a minimal number of SL4/SL5 air-gapped, HSM-sharded enclaves exposing metered inference-only APIs.
2. **Equal internal restrictions:** Lab executives, researchers, and contractors face the exact same scoped access controls, audit logs, and conflict checks as external vetted researchers. No secret corporate super-access is permitted.
3. **Objective eligibility and appeals:** Access decisions rely on documented technical qualifications and legal safety criteria, with independent appeals so critics or economic competitors cannot be excluded ideologically.
4. **Published reconsideration dates:** Every restriction carries a mandatory review date tied to defensive progress (such as deployment of upstream nucleic-acid screening or structural software hardening) so restrictions expire when the asymmetry closes.
5. **Physical bottleneck and structural defense hardening:** Because weights can eventually leak through espionage or independent reproduction, safety cannot rely solely on secrecy. Investment must prioritize defenses that hold even after leakage: cryptographic screening attestation on DNA synthesis reagents and benchtop printer firmware, agnostic bio-resilience (wastewater metagenomics, far-UVC/HEPA air hardening, rapid surge vaccine platforms), and structural cyber exploit-class elimination (memory-safe infrastructure, default-deny micro-segmentation, and automated virtual patching).

---

## Portable Software Interfaces and Cooperative Sustainability

Interoperability turns openness into practical independence. Applications couple to a portable provider interface rather than a vendor SDK:

```ts
export interface IntelligenceRequest {
  model: { id: string; digest: string }
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>
  outputSchema?: Record<string, unknown>
  constraints?: { maxTokens: number; maxCostMicros: number; timeoutMs: number }
  privacy?: { residency: string[]; retainLogs: false }
}

export interface IntelligenceProvider {
  describe(): Promise<{ providerId: string; jurisdiction: string; signingKey: string }>
  capabilities(): Promise<{ models: string[]; structuredOutput: boolean; localOnly: boolean }>
  infer(request: IntelligenceRequest): AsyncIterable<{ type: "token" | "done" | "error"; payload: string }>
}

export interface ExecutionPermission {
  subject: string
  resource: string
  operations: string[]
  purpose: string
  expiresAt: string
  approvalRequired: boolean
}
```

### Portable Personal Memory Layout

```text
personal-memory/
  profile/            # User identity and local preferences
  documents/          # Indexed local files with content hashes
  conversations/      # Open JSONL transcripts with model digests
  workflows/          # Portable agent definitions and tool bindings
  permissions/        # Local capability policies and revocation logs
  provenance/         # Source citations and verification receipts
```

### Ten Interoperability Acceptance Tests

| Test | Pass condition |
| --- | --- |
| Provider swap | Identical workflow runs across two independent providers without code edits |
| Model swap | Switching compatible open models preserves schema conformance |
| Memory export | Full personal archive imports cleanly into a second client |
| Manifest verification | Offline verifier validates model checksums and detached evaluator signatures |
| Permission enforcement | Unauthorized tool invocations fail deterministically outside the model |
| Data isolation | Restricted corpus keys cannot leak into public build outputs |
| Failure recovery | Interrupted long-running jobs resume or halt safely without duplicate side effects |
| Usage reconciliation | Client metering matches provider billing logs within tolerance |
| Cancellation propagation | Abort signal terminates remote inference promptly |
| Conformance independence | Independent third-party implementation passes the full spec suite |

### Sustainable Cooperative Economics

Open intelligence does not require zero-price compute. Illustrative inference cooperative unit economics demonstrate viability at modest regional scale: 10,000 members paying $25/month ($250,000/month revenue) against $12/member compute, $3/member support, and $80,000/month fixed operations ($230,000/month total cost) reaches break-even at **8,000 members** and yields a $20,000/month reserve surplus. Revenue must remain strictly decoupled from governance authority: large enterprise buyers receive SLA contracts, never board vetoes or research censorship rights.

Consistent with **Gap 4**, early consortium governance stays lean (small technical maintainer groups using forkable open specs) and incorporates multi-constituency boards (researchers, civil liberties specialists, cooperatives, universities, public representatives) only once financial reserves or governed R4 stewardship create genuine capture incentives.

### Staged Implementation Path

| Stage | Horizon | Illustrative budget | Concrete deliverables |
| --- | --- | --- | --- |
| Stage 1: Reference stack | 0-6 months | $10K-$150K | Portable inference protocol, signed registry, memory export, Keel permission hooks |
| Stage 2: Research pilot | 6-18 months | $250K-$2M | Rights-verified sample corpora, independent eval harness, university collaboration |
| Stage 3: Federated network | 18-36 months | $2M-$20M | Multi-node cooperative inference, NAIRR/academic compute integrations |
| Stage 4: Open model program | 3-5+ years | $20M-$500M+ | Shared foundation-model runs, reproducible checkpoints, endowment capitalization |

---

## Epistemic Status and Open Limits

- **Established engineering today:** Portable inference protocols, cryptographic model manifests, local quantized execution (3B-70B), rights-aware corpus registries, external capability gateways, and formal verification of surrounding authorization logic.
- **Institutional designs requiring validation:** Cooperative break-even projections, multi-operator R4 governance charters, and grant-to-endowment funding ladders are conceptual models rather than audited financial commitments.
- **Unresolved open problems:**
  1. **The dual-use boundary:** Drawing a crisp, durable line between general scientific reasoning and narrow catastrophic uplift (Gap 2) remains an open research problem. Any R3/R4 threshold must be treated as provisional and revisited as empirical red-team data improves.
  2. **Post-training unlearning:** Removing copyright or privacy-violating data from already-trained weights has no rigorous guarantee today.
  3. **Frontier capital parity:** Sustaining open frontier pretraining against multi-billion-dollar proprietary clusters remains an unsolved capital formation challenge unless algorithmic efficiency or public research compute closes the gap.

---

**Related chapters:** [gaps-and-fixes.md](gaps-and-fixes.md) · [solution-space.md](solution-space.md) · [05-distributed-compute.md](05-distributed-compute.md) · [08-agent-security.md](08-agent-security.md) · [10-frontier-safety.md](10-frontier-safety.md)
