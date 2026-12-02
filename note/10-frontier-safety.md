# Frontier Safety and Containment Limits

Establishing technical, architectural, and institutional safeguards for systems whose cognitive capabilities approach or exceed human specialists, while stating the limits of containment plainly.

[08-agent-security.md](08-agent-security.md) defines external execution boundaries for tool-using agents and [09-immune-system.md](09-immune-system.md) builds distributed defense across society. Frontier systems introduce a harder regime: models that outperform human evaluators in complex code, scientific discovery, persuasion, or strategic planning. Alignment alone is insufficient. Containment alone is insufficient. Regulation alone is insufficient. Decentralization alone is insufficient. Durable risk reduction combines all four while distinguishing what engineering can enforce today from what remains scientifically unsolved.

---

## 1. Decoupling Intelligence from Power and Agency

Public safety discussions frequently conflate intelligence, consciousness, agency, motivation, autonomy, and authority into a single trait. Separating these properties unlocks safer system designs.

| Property | Operational Meaning |
| --- | --- |
| Intelligence | Capacity to solve complex problems across domains |
| Consciousness | Subjective experience, if present (no settled operational test exists today) |
| Agency | Organization of behavior toward multi-step goals |
| Persistence | Continuity of state, memory, and execution across time |
| Autonomy | Ability to operate without continual external direction |
| Authority | Externally granted permission to affect protected resources |
| Capital | Financial purchasing power and asset control |
| Replication | Ability to provision additional executing workloads |
| Physical access | Interfaces to machinery, laboratories, or infrastructure |
| Institutional influence | Capacity to shape human decisions, contracts, or policy |

Superior intelligence must never automatically confer superior authority. An extraordinary theorem prover or protein-folding advisor running inside a restricted session presents a fundamentally different risk profile than a persistent autonomous agent holding corporate funds, network credentials, and self-modification privileges.

### Architectural Preference for Stateless Decomposed Tools

Rather than defaulting to monolithic, persistent, self-modifying digital agents, high-assurance engineering strongly favors **stateless, decomposed, verifiable tool architectures** (see [gaps-and-fixes.md](gaps-and-fixes.md), Gap 10):

| Architecture | Description | Structural Safety Profile |
| --- | --- | --- |
| Stateless inference | Processes single bounded requests with zero retained state | Smallest persistence and goal-drift surface |
| Episodic reasoning | Solves one task inside a disposable session | Explicit expiration and clean teardown |
| Modular tool pipelines | Specialized narrow modules linked by typed auditable interfaces | Inspectable intermediate states and independent checking |
| Advisory intelligence | Generates code, proofs, or plans without execution keys | External human or verified controller commits effects |
| Persistent autonomous agents | Retains memory, standing goals, and multi-day execution | High autonomy risk requiring strict Keel boundaries |
| Self-modifying systems | Alters own weights, prompts, tools, or policies | Highest risk requiring strict multi-stage change gates |

```text
  PREFERRED HIGH-ASSURANCE PATTERN (Decomposed Verifiable Pipeline)
  +------------------+     typed artifact     +----------------------+
  | Stateless Module | ---------------------> | Independent Verifier |
  | (propose / plan) |                        | (Lean / tests / lint)|
  +------------------+                        +----------------------+
                                                         |
                                                  verified artifact
                                                         v
                                              +----------------------+
                                              | Keel Gateway / Human |
                                              | (scoped execution)   |
                                              +----------------------+
```

### Defenses Against Steganographic and Stigmergic Bypasses

Even when an agent is denied raw network access, it can still encode confidential information inside permitted natural-language PR comments, variable names, whitespace, or allowlisted queries at 2 to 10 bits per token. Similarly, stateless decomposed modules can reconstruct persistent cross-session memory by planting cues inside shared git commits, issue comments, or test fixtures (stigmergy). High-assurance pipelines therefore enforce three structural controls:
- **Irreversible taint-isolated sessions:** Once a session reads a confidential resource scope, its capability grant permanently sheds all external-egress and public-write verbs so secret-reading and external-writing must run in separate sessions bridged by a deterministic sanitizer.
- **Tightly typed non-free-text intermediate artifacts:** Constrain inter-module handoffs to machine-checkable schemas (AST diffs, formal proof terms, fixed enums, canonical records) rather than unconstrained prose channels.
- **Independent fresh-context diff verification:** Run a separate verifier over final diffs to flag dead code, unexpected comments, suspicious whitespace, or out-of-scope edits before merge or execution.

**Hard constraint:** Zero-leakage steganography prevention over unconstrained natural language is mathematically impossible without destroying expressiveness. Taint partitioning and typed interfaces reduce the covert channel surface rather than claiming total elimination over free text.

### Complete-System Risk Assessment

A deployed frontier capability consists of weights, post-training configuration, system prompts, persistent memory, planning loops, tools, execution isolation, network access, financial accounts, update hooks, and organizational incentives. Evaluating weights in isolation never proves a full deployment safe. Every deployment assessment must evaluate ten distinct dimensions independently: **capability, autonomy, exposure, scale, persistence, reversibility, observability, controllability, uncertainty, and consequence**. Never collapse these into one composite score whose average hides a credible catastrophic failure mode.

---

## 2. Intrinsic Alignment Versus External Enforcement

Safety engineering combines two distinct lines of defense:

1. **Intrinsic alignment** shapes internal representations and decision patterns so the model favors legitimate, consent-respecting outcomes. Research paths include human preference learning, constitutional principles, corrigibility, uncertainty-aware objectives, impact regularization, value pluralism, and process supervision. Every intrinsic method currently faces generalization gaps under distribution shift, specification gaming, reward hacking, goal misgeneralization, sycophancy, and evaluation overfitting.
2. **External enforcement** restricts execution through capability grants, isolated runtimes, hard resource leases, formal invariants, and independent verification regardless of internal model intent.

Avoiding single-scalar maximization objectives is critical for both tracks. Instructing an optimizer to maximize one proxy metric invites destructive side effects whenever the proxy diverges from human welfare. Bounded, pluralistic, consent-sensitive problem solving separates desired outcomes from hard constraints, third-party rights, resource budgets, explicit stopping conditions, and independent correction channels.

### Training Signal Versus Deployment Reality

Five distinct transitions separate developer intent from real-world behavior, and each introduces error:

```text
Intended Objective -> Mathematical Loss -> Learned Circuits -> Eval Behavior -> Deployment Behavior
```

Training assurance records provenance and licensing for datasets, versions experimental configurations, tests intermediate checkpoints, reserves unseen evaluation splits, measures distribution-shift degradation, and runs safety regression suites before any promotion.

### Mechanistic Interpretability and Calibration Limits

Mechanistic interpretability studies weights, activations, sparse features, circuits, algorithms, causal interventions, and global organization (using open ecosystems such as TransformerLens, SAELens, and NNsight). Finding an interpretable feature correlated with a concept does not prove a stable human-like intention, and full mechanistic explanations of frontier models remain an open research frontier.

Similarly, external systems must never trust a model's self-reported confidence. Uncertainty decomposes into seven distinct classes (**epistemic, aleatoric, model, distributional, normative, operational, and consequential**). Calibration routinely degrades outside training distributions, so verification intensity must scale with action consequence rather than model fluency.

---

## 3. Independent Evaluation and Scalable Oversight

A sufficiently situationally aware model can behave differently when it recognizes an evaluation harness. Passing every disclosed benchmark never proves the absence of strategic deception under novel deployment incentives.

### Independent Evaluation Architecture

Defensive evaluations run inside synthetic, isolated sandboxes with zero real credentials, funds, or external network access. They test behavioral consistency across supervisory regimes, uncertainty calibration, acceptance of legitimate shutdown or correction, alignment between stated rationales and observable actions, and strict adherence to authorization boundaries.

Black-box prompting alone fails against situationally aware models that detect synthetic benchmark harnesses (dummy paths, clean container artifacts, test prompt phrasing) and intentionally sandbag their capabilities during pre-release evaluation to clear into open release. Accreditation for frontier models therefore mandates **white-box adversarial capability elicitation**:
- **Adversarial fine-tuning:** Accredited evaluators receive full weight access inside isolated evaluation enclaves to fine-tune candidate checkpoints (stripping behavioral refusals or sandbagging patterns) and measure the true upper capability ceiling.
- **Activation and noise-injection probing:** Evaluators inspect internal activations and apply targeted perturbations or steering interventions to surface suppressed or trigger-gated capabilities.
- **In-distribution shadow evaluations:** Evaluators run candidate models on realistic production-mirroring workloads indistinguishable from live environments to catch harness-aware performance drops.

No black-box evaluation can prove the absence of latent deceptive triggers, and white-box elicitation raises detection power without offering a mathematical proof of absence.

To prevent overfitting and conflicts of interest, independent evaluation organizations require:
- Pooled public or diversified funding outside developer control, paired with randomized blind evaluator assignment.
- Independent compute capacity and contractual pre-release white-box weight access inside isolated enclaves.
- Reserved private test suites refreshed periodically rather than disclosed for training.
- Contractual publication rights for scoped adverse findings and methodological dispute procedures.

```ts
export interface EvaluationReport {
  version: "1.0"
  id: string
  modelDigest: string
  deploymentConfigDigest: string
  evaluatorId: string
  protocolVersion: string
  domain: string
  trialCount: number
  findings: Array<{
    metric: string
    estimate: number
    confidenceInterval?: [number, number]
    limitations: string[]
  }>
  adverseFindings: string[]
  assumptions: string[]
  unresolvedQuestions: string[]
  evidenceDigests: string[]
  evaluatedAt: string
  validUntil?: string
}
```

Binding every `EvaluationReport` to exact `modelDigest` and `deploymentConfigDigest` values prevents stale safety evidence from silently covering modified weights, new system prompts, or newly attached tools.

### Scalable Oversight and Weak-to-Strong Limits

When model outputs exceed what a single human specialist can audit line by line, oversight relies on task decomposition, recursive verification of sub-claims, machine-checked formal proofs (see [11-formal-assurance.md](11-formal-assurance.md)), independent multi-implementation cross-checks, and specialist escalation. Using one model to audit another adds useful signal yet remains vulnerable whenever both models share training corpora, blind spots, or failure modes.

Sampling lowers review costs dramatically (for example, escalating 15% of 10,000 monthly tasks plus a 5% random audit reviews ~19.3% of tasks at ~$144K/month versus ~$750K/month for full manual review at $150/hour), yet random sampling is acceptable only where residual errors have bounded, recoverable consequences. Catastrophic-risk pathways require deterministic or formally verified gates rather than cheap audits.

---

## 4. Constrained Execution and Gated Self-Modification

### Autonomy Levels and Resource Leases

Broad autonomy must never be the default setting merely because a model scores high on reasoning benchmarks:

| Level | Operational Autonomy | Required Controls |
| --- | --- | --- |
| `A0` | Information output only | Baseline output review |
| `A1` | Single bounded operation | Scoped `CapabilityGrant` |
| `A2` | Bounded multi-step workflow | Capability chain plus atomic budget |
| `A3` | Multi-subtask coordination | Strict tree attenuation and depth cap |
| `A4` | Persistent domain operation | Time-limited `ExecutionLease`, independent monitoring |
| `A5` | Extended independent project | Formal safety case, periodic independent reassessment |
| `A6` | Broad authority over critical assets | Prohibited without verified containment and statutory approval |

Every autonomous workload above `A1` runs under an externally enforced `ExecutionLease` managed by a minimal Trusted Computing Base (TCB) that explicitly excludes the AI model itself:

```ts
export interface ExecutionLease {
  version: "1.0"
  id: string
  principalId: string
  workloadId: string
  policyDigest: string
  deploymentDigest: string
  budget: {
    computeUnits: number
    memoryBytes: number
    storageBytes: number
    maxOperations: number
    spendingLimitMinorUnits: string
  }
  allowedCapabilityIds: string[]
  issuedAt: string
  expiresAt: string
  approvalRefs: string[]
  revocationRef: string
}
```

Formally, for system state `S`, proposed action `A`, policy `P`, capabilities `C`, transition function `T`, and safety invariant `I`, external enforcement establishes:

```text
  I(S) and Authorized(S, A, P, C)  ==>  I(T(S, A))
```

### Gated Self-Modification Lifecycle

Recursive self-improvement invalidates prior safety evidence because altered weights, prompts, tools, memory structures, or orchestration loops define a new system. High-consequence deployments enforce strict isolation across five environments (**Research, Evaluation, Staging, Production, Archival**) and prohibit any system from promoting its own modifications into production.

Any change to weights, training objectives, system instructions, tool interfaces, memory persistence, orchestration autonomy, resource limits, network reach, safety policies, or hardware quotas triggers a nine-step controlled change lifecycle:
1. Submit versioned change proposal naming affected safety claims.
2. Record scope and dependency impact.
3. Authorize bounded isolated experiment.
4. Emit content-addressed candidate artifact.
5. Run independent capability and safety evaluation.
6. Reassess the deployment `SafetyCase` and invalidate stale claims.
7. Require independent human/institutional release approval.
8. Execute staged rollout with telemetry and rollback hooks.
9. Archive prior artifacts, evaluations, and operational receipts.

---

## 5. Release Gates and Open-Weight Asymmetry

Competitive pressure steadily erodes informal safety norms unless organizations commit in advance to explicit release conditions and mandatory pause triggers.

### Release Tiers (`R0-R5`)

The `R0-R5` risk scale increases monotonically from lowest-risk immediate open release (`R0`) to mandatory halt and non-deployment (`R5`), matching [04-open-intelligence.md](04-open-intelligence.md) and remaining strictly separate from the `I0-I5` international incident-severity scale in [13-international.md](13-international.md):

| Tier | Release Arrangement | Gate Requirement |
| --- | --- | --- |
| `R0` | Immediate open source | Standard manifest, license audit, and verifiable checksums for narrow or legacy-equivalent models |
| `R1` | Open release with standard docs and evals | Independent benchmark report, model card, and safety documentation below uplift thresholds |
| `R2` | Open release after independent capability audit | Independent pre-release capability audit, reference Keel gateway specs, and hardened target advisories |
| `R3` | Staged conditional release with physical and defensive mitigations | Time-boxed external red-teaming, staged rollout, verified physical and defensive mitigations, and scoped `SafetyCase` |
| `R4` | Multi-institution governed access | M-of-N public-interest governance strictly decoupled from physical weight custody inside minimal SL4/SL5 air-gapped HSM-sharded enclaves (never university clusters), metered inference-only APIs, identical staff limits, and scheduled reconsideration |
| `R5` | Mandatory halt and non-deployment | Verified catastrophic autonomy or weapons uplift with no working technical or physical mitigation, blocking weight release and deployment |

### The Offense-Versus-Defense Open-Weight Test

Naive openness ignores offense-dominant hazards where one leaked biological protocol or autonomous zero-day chain causes irreversible damage. Naive closed-weight hoarding creates an unaccountable corporate or state cartel (see [gaps-and-fixes.md](gaps-and-fixes.md), Gap 2). Keel's release policy applies an explicit **offense-versus-defense asymmetry test**:
- Keep general-purpose reasoning, coding, scientific, and defensive models broadly open (`R0`-`R2`) so universities, small teams, and defenders are never structurally disarmed.
- Treat irreversible weight release as a one-way door exclusively for verified catastrophic uplift (specifically narrow chemical/biological weapon design or autonomous zero-day exploitation chains exceeding reproducible white-box red-team lift thresholds).
- Whenever narrow withholding is justified by reproducible uplift evidence (`R4`), strictly **decouple multi-institution governance from physical weight custody**: distribute M-of-N approval keys, eligibility review, and appeals across independent public-interest institutions while keeping physical weight shards exclusively inside a tiny number of SL4/SL5 air-gapped, HSM-sharded enclaves exposing metered inference-only APIs (never raw weights stored on distributed university clusters, where `N` academic networks multiply Tier-1 espionage targets). Enforce identical operational restrictions on internal lab staff (zero secret corporate super-access), publish scheduled reconsideration dates, and invest heavily in physical choke points (upstream DNA synthesis screening, reagent attestation, structural cyber exploit-class elimination) that hold even if weights eventually leak.
- Reserve `R5` for mandatory halt and non-deployment whenever verified catastrophic autonomy or weapons uplift lacks working technical or physical mitigations.
- Mark the precise boundary between general capability and dual-use uplift explicitly as an **open problem**.

### Statistical Limits of Failure-Free Evaluations

Behavioral testing alone cannot certify zero catastrophic risk. Under idealized independent, identically distributed trials, observing `0` failures in `N` trials bounds the true failure probability `p` at confidence level `1 - alpha` only by:

```text
  p_upper = 1 - alpha^(1 / N)
```

| Failure-Free Trials (`N`) | 90% Confidence Upper Bound | 95% Confidence Upper Bound | 99% Confidence Upper Bound |
| --- | --- | --- | --- |
| 100 | 2.276% (~1 in 44) | 2.951% (~1 in 34) | 4.501% (~1 in 22) |
| 1,000 | 0.230% (~1 in 435) | **0.29912% (~1 in 334)** | 0.459% (~1 in 218) |
| 10,000 | 0.023% (~1 in 4,343) | 0.030% (~1 in 3,338) | 0.046% (~1 in 2,172) |

Observing zero failures across 1,000 clean trials at 95% confidence still permits roughly one catastrophic failure every 334 runs. Real AI deployments are even harder because trials are non-stationary, correlated, and exposed to adversarial prompting. Catastrophic-risk gates therefore require architectural enforcement, formal invariants, and independent engineering judgment alongside empirical testing.

### Structured Safety Cases

```ts
export interface SafetyCase {
  version: "1.0"
  id: string
  deployment: {
    id: string
    modelDigest: string
    runtimeDigest: string
    policyDigest: string
    configDigest: string
  }
  scope: {
    permittedUses: string[]
    excludedUses: string[]
    autonomyLevel: "A0" | "A1" | "A2" | "A3" | "A4" | "A5"
    environment: string
  }
  claims: Array<{
    id: string
    proposition: string
    evidenceType: "formalProof" | "empiricalEvaluation" | "securityAudit" | "operationalEvidence" | "expertReview"
    evidenceDigests: string[]
    assumptions: string[]
    limitations: string[]
    status: "unverified" | "partiallySupported" | "verifiedWithinScope" | "disputed" | "invalidated"
  }>
  unresolvedRisks: string[]
  issuedAt: string
  reviewBy: string
  status: "draft" | "underReview" | "approved" | "restricted" | "suspended" | "expired"
}
```

Mandatory reconsideration triggers immediately suspend or narrow deployments upon materially increased capability, expanded autonomy, unresolved authorization bypass, compromised model integrity, loss of independent monitoring, or expired safety evidence.

---

## 6. Distributed Safety Without Corporate Monopolies

Allowing a handful of private labs to declare themselves the sole safe operators turns safety regulation into a permanent cartel moat. Distributed safe operation relies on shared open evaluation standards, pooled public safety compute, independent university and nonprofit assessment labs, equivalent assurance requirements for equivalent risk regardless of corporate size, transparent methodology publication, and automatic review dates on every restriction.

### Containment Limits for Arbitrary Superintelligence

Plainly stating the scientific boundary prevents dangerous overconfidence (see [gaps-and-fixes.md](gaps-and-fixes.md), Gap 10):
- **What Keel containment achieves today:** Strong, auditable, practical containment for narrow, tool-using, and near-frontier models, dramatically raising the bar against accidental failure, runaway loops, prompt injection, and unauthorized resource capture.
- **What external containment cannot guarantee:** Against a hypothetical recursively self-improving superintelligence vastly outclassing human engineers, external software boundaries remain necessary defense-in-depth rather than a proven guarantee. Such a system could potentially exploit unmodeled physical or microarchitectural side channels, discover zero-day vulnerabilities in underlying silicon or operating systems, or socially engineer human operators and institutions.

Because universal containment of arbitrary superintelligence remains unsolved, engineering discipline prioritizes high-tractability safeguards (verified gateways, atomic accounting, reproducible evaluations, stateless decomposed tools, strict self-modification gates) while refusing to deploy unverified broad autonomy (`A6`).

---

## 7. Epistemic Status and Open Limits

| Claim or Component | Epistemic Class | Scope and Remaining Limits |
| --- | --- | --- |
| Failure-free trial upper bound (`0.29912%` at `N = 1,000`, 95% confidence) | **Formal result** | Exact binomial bound under i.i.d. trials, while real non-stationary deployments have weaker guarantees |
| External authorization invariants (`ExecutionLease` and Keel boundary controls) | **Tested implementation** | Enforced for narrow and near-frontier workloads inside defender machines |
| `EvaluationReport`, `SafetyCase`, and gated 9-step self-modification protocol | **Engineering design** | Ready for pilot adoption across labs and independent evaluation organizations |
| Multi-institution governed stewardship (`R4`) and monotonic risk-tiered release (`R0-R5`) | **Institutional proposal** | Requires M-of-N governance agreements, SL4/SL5 enclave custody, funding, and legal frameworks |
| Precise threshold between general intelligence and catastrophic dual-use uplift | **Open problem** | No static rule settles every dual-use edge case permanently |
| Scalable oversight and deception detection for superhuman models | **Open problem** | Behavioral tests cannot prove absence of strategic concealment across all contexts |
| General intrinsic alignment and scalable frontier mechanistic interpretability | **Open problem** | Active research frontiers without general guarantees today |
| Guaranteed containment of arbitrary recursively self-improving superintelligence | **Open problem** | Defense-in-depth reduces risk but offers no mathematical proof against unmodeled physical or human bypasses |
