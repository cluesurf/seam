# Anti-Capture and Institutional Integrity

A centralized AI safety regulator with unchecked surveillance authority, exclusive control over compute allocation, and unilateral licensing power creates a systemic hazard comparable to the risks it aims to govern. Commercial labs, standards bodies, nonprofits, and auditing firms face parallel pressures. Institutional failure rarely requires a conspiracy. Ordinary financial incentives, information asymmetry, career pipelines, and unreviewed discretion slowly capture even well-meaning organizations. This chapter designs corruption resistance as a security engineering discipline, pairing **structural exit** (Gap 4) with **cryptographic tamper-evidence and physical entry-time audits** (Gap 9).

---

## Ten Design Principles and Exit-First Primacy

No institutional architecture eliminates the possibility of corruption. The engineering objective is to make abuse difficult to conceal, unprofitable to execute, straightforward to investigate, and incapable of causing irreversible systemic lock-in.

| Principle | Operational Requirement |
| --- | --- |
| Separation of powers | No single institution holds rulemaking, enforcement, operations, and evaluation simultaneously |
| Independent verification | No institution acts as the sole judge of its own compliance |
| Transparency | Consequential public spending and administrative rulings emit reviewable evidence |
| Privacy | Accountability boundaries never expand into general personal surveillance |
| Contestability | Affected parties hold funded, timely channels to appeal adverse decisions |
| Replaceability | Essential services continue operating when leadership or contractors are replaced |
| Portability | Users and agencies leave a compromised provider without losing data or workflows |
| Distributed ownership | Critical compute and governance assets sit outside any single capital bloc |
| Bounded authority | Every extraordinary power specifies scope, legal basis, and automatic expiration |
| Institutional redundancy | Compromise of one body leaves parallel evaluators and operators intact |

Following [gaps-and-fixes.md](gaps-and-fixes.md) (Gap 4), internal checks ("voice") degrade over time whenever one institution accumulates monopoly leverage. Every anti-capture design therefore rests on **low-cost exit**: open-licensed specifications, portable formats, multi-operator compute, and independent evaluator networks so stakeholders can route around any captured institution in days.

---

## Complete 24-Threat Corruption Taxonomy

Bribery represents only one failure channel. Many of the most damaging forms of capture unfold through entirely lawful funding, staffing, and informational dependencies.

| Threat Mode | Capture Mechanism | Structural Defense |
| --- | --- | --- |
| Bribery | Direct payment in exchange for official action | Segregated financial authority and forensic audit |
| Extortion | Abuse of regulatory or access power to extract concessions | External confidential reporting and judicial review |
| Embezzlement | Diversion of organizational or public funds | Multi-party payment release and physical delivery checks |
| Nepotism | Preferential awards or hiring for relatives | Mandatory disclosure and independent selection panels |
| Cronyism | Preferential treatment of professional associates | Objective scored criteria and blind technical review |
| Regulatory capture | Regulated firms dominate rulemaking agendas | Pluralistic standing and independent agency research |
| Cognitive capture | Officials adopt incumbent framing uncritically | Competing technical red teams and dissenting reports |
| Informational capture | Regulators rely solely on vendor-supplied test data | Public evaluation clusters and independent red-teaming |
| Financial capture | Budget depends on one donor or industry fee pool | Diversified funding ceilings and operating reserves |
| Procurement capture | Solicitations tailored to favor one vendor | Performance-based specs and multi-bid benchmarking |
| Standards capture | Technical rules encode incumbent patents or tooling | Royalty-free IP rules and multiple required implementations |
| Research capture | Sponsor contracts suppress or skew negative results | Binding publication-independence clauses |
| Personnel capture | Revolving-door career prospects bias decisions | Conflict registries, recusal, and post-employment limits |
| Judicial capture | Review forums lose practical independence | Public reasoned orders and multi-tier appeal venues |
| Political capture | Concentrated interests steer statutory discretion | Statutory boundaries, disclosures, and open records |
| Administrative sabotage | Internal staff stall or hollow out lawful mandates | Milestone telemetry and external performance audits |
| Institutional self-preservation | Bodies defend budget and turf over public mission | Statutory sunsets and zero-based external reviews |
| Metric manipulation | Officials game summary KPIs while outcomes worsen | Raw auditable evidence and independent sampling |
| Emergency-power expansion | Temporary crisis rules become permanent controls | Hard automatic expiration timers and renewal review |
| Infrastructure capture | Physical compute or keys concentrate in one operator | Cooperative ownership and tested workload migration |
| Algorithmic capture | Automated scoring embeds biased institutional priorities | External audit access and human appeal authority |
| Surveillance abuse | Oversight logs expand into behavioral tracking | Strict data minimization and purpose-separated stores |
| Whistleblower suppression | Retaliation silences internal operational warnings | External encrypted intake and statutory anti-retaliation |
| Oversight capture | Auditors grow financially dependent on audited clients | Pooled funding, independent appointment, and rotation |

### Cybersecurity Mapping and Formal Risk Registry

Treating institutional abuse like a software threat model converts vague governance concerns into testable controls.

| Security Concept | Institutional Equivalent |
| --- | --- |
| Attack surface | Unbounded discretionary authority |
| Privilege escalation | Informal expansion of jurisdiction or emergency scope |
| Credential compromise | Conflicted official or compromised signatory |
| Supply-chain attack | Captured subcontractor, cloud host, or evaluator |
| Insider threat | Authorized staff abusing access or procurement scoring |
| Zero trust | Independent verification of consequential decisions |
| Defense in depth | Overlapping audit, legal, cryptographic, and exit layers |
| Fault isolation | Legal and operational firewalls across ecosystem entities |
| Penetration testing | Authorized synthetic abuse and takeover drills |

Every consequential authority registers an auditable risk record:

```json
{
  "risk_id": "GOV-001",
  "authority": "compute_access_administration",
  "scenario": "improper_denial_of_lawful_compute_access",
  "affected_parties": ["independent_researchers", "small_businesses", "individuals"],
  "preventive_controls": [
    "published_eligibility_criteria",
    "signed_decision_rationale",
    "separation_of_decision_and_appeal"
  ],
  "detective_controls": [
    "independent_allocation_audit",
    "statistical_disparity_review"
  ],
  "corrective_controls": [
    "independent_appeal_reversal",
    "mandatory_access_restoration"
  ],
  "review_interval_days": 90
}
```

---

## Countering Informational Dependency and Regulatory Moats

Advanced AI labs often hold vastly more technical staff and compute than the agencies overseeing them. When regulators depend on vendors to define risks and run benchmarks, capture occurs automatically.

```
CAPTIVE MODEL                                INDEPENDENT OVERSIGHT MODEL
[Frontier Lab] --(self-tests)--> [Agency]    [Frontier Lab] --(authorized access)--> [Public Eval Cluster]
       ^                             |                                                       |
       +---(revolving door / fees)---+       [Academic & Nonprofit Labs] <----(replication)--+
                                                                     |
                                                                     v
                                                   [Agency + Public Audit Record]
```

Credible oversight requires nine independent internal capabilities: permanent public-sector researchers, legally authorized model evaluation access, dedicated evaluation compute clusters, independently maintained benchmarks, isolated testing sandboxes, independent statisticians, adversarial security researchers, specialized enforcement counsel, and neutral research operations.

### Preventing Regulatory Moats

Uniform compliance burdens crush small labs while entrenching incumbents. Tie compliance duties strictly to **demonstrated capability and execution risk**:

| Lower-Risk Activity (Light Baseline) | Higher-Risk Activity (Strict Oversight) |
| --- | --- |
| Local educational assistants | Autonomous control of critical physical infrastructure |
| Sandboxed coding tools | Unrestricted execution of external financial or network actions |
| Public document summarization | Processing classified or sensitive personal records |
| Small-scale academic models | Verified catastrophic bio, cyber, or autonomy uplift thresholds |

Provide shared public testing facilities, open compliance toolkits, and standardized machine-readable evidence formats so small teams meet safety bars without building billion-dollar legal departments.

### Revolving-Door Conflict Controls

Movement between industry, academia, and government transfers technical skill, yet unmonitored financial ties bias official judgment. Under US law (including 18 U.S.C. §208 financial conflicts, 18 U.S.C. §207 post-employment restrictions, and FAR procurement integrity rules), institutions should enforce ten controls: initial, periodic, and event-triggered financial disclosures, mandatory recusal, independent replacement assignment, lawful divestiture where required, statutory cooling-off periods, documented waiver review, independent assignment monitoring, and dispute appeals.

Automated conflict screening software checks each assigned evaluator or contracting officer against restricted disclosure tables, routes any potential match to an independent ethics officer, and logs the final clearance or recusal without making automated accusations.

---

## Procurement Integrity and Segregated Financial Controls

Public procurement concentrates financial temptation. Monitoring systems should flag eleven risk patterns for qualified human review (never as automatic proof of crime): unusually narrow vendor-tailored specifications, single-bid competitions, repeated sole-source awards, ballooning post-award modifications, unexplained unit-price spreads, vague acceptance criteria, repeated affiliate awards, opaque subcontracting chains, payments ahead of verified delivery, undisclosed reviewer conflicts, and proprietary migration lock-in.

Enforce an **8-stage secure procurement lifecycle**: Requirements (market research) -> Solicitation (public channels) -> Evaluation (independent scored review) -> Award (recorded authority) -> Delivery (objective technical acceptance) -> Payment (verified milestone release) -> Audit (financial and modification review) -> Exit (live portability test).

### Financial Duty Segregation

Aligned with the GAO Green Book (2025 revision effective FY2026), no single official initiates, approves, pays, and verifies a material expenditure:

| Financial Function | Responsible Party |
| --- | --- |
| Request expenditure | Operating program unit |
| Confirm budget availability | Finance office |
| Verify statutory and contract compliance | Procurement or legal counsel |
| Authorize disbursement | Independent delegated officer |
| Execute funds transfer | Treasury or payment rail |
| Verify physical or software delivery | Independent technical acceptance lead |
| Reconcile accounts | Separate accounting staff |
| Audit full chain | External independent auditor |

Layer audit frequencies across continuous automated reconciliation, monthly account closing, quarterly public spending reports, annual independent financial audits, periodic internal-control reviews, event-triggered forensic reviews, and end-of-program asset disposition audits. Route public complaints strictly according to legal jurisdiction (GAO, agency Inspectors General, DOJ, OGE, Office of Special Counsel, California State Auditor, FPPC, or municipal auditors).

---

## Cryptographic Ledgers Paired with Entry-Time Fraud Audits

As identified in [gaps-and-fixes.md](gaps-and-fixes.md) (Gap 9), cryptographic transparency logs are routinely oversold as a complete anti-corruption cure. A rigorous architecture separates **post-entry tampering** from **entry-time fraud**.

| Fraud Surface | What Cryptography Proves | Required Non-Cryptographic Countermeasure |
| --- | --- | --- |
| Retroactive record deletion or alteration | Detected deterministically via Merkle consistency proofs and independent witnesses | At least 3 independent log witnesses hosted outside the operating agency |
| Padded invoice entered cleanly on day one | **Cannot detect** (garbage in stays tamper-evident garbage) | Competitive open bidding and published public unit-cost benchmarks |
| Ghost vendor or undelivered hardware | **Cannot detect** | Unannounced physical delivery inspections and hardware serial audits |
| Kickbacks or rigged technical scoring | **Cannot detect** | Rotating blinded evaluators, forensic accounting, and whistleblower bounties |
| Fake or non-functional software deliverable | **Cannot detect** | Mandatory open-source deliverable verification and reproducible acceptance tests |

### Hash-Chained Expenditure Record Schema

```json
{
  "event_id": "expense_00342",
  "event_type": "payment_authorized",
  "program_id": "public_compute_pilot",
  "contract_id": "contract_00128",
  "amount_minor_units": 25000000,
  "currency": "USD",
  "benchmark_unit_cost_ref": "gpu_hour_index_2026_q4",
  "physical_acceptance_ref": "inspection_report_0091",
  "evidence_digest": "sha256:9f86d081884c7d659a2feaa0c55ad015...",
  "authorization_digest": "sha256:4e07408562bedb8b60ce05c1decfe3ad...",
  "previous_checkpoint": "sha256:6b86b273ff34fce19d6b804eff5a3f57...",
  "timestamp": "2026-12-01T14:00:00Z",
  "signatures": ["sig_finance_officer", "sig_acceptance_lead"]
}
```

### Independent Witness Protocol

1. Fetch the latest signed Merkle checkpoint from the operating ledger.
2. Verify cryptographic signatures against pinned institutional keys.
3. Verify append-only consistency proofs against the prior accepted checkpoint.
4. Spot-check inclusion proofs for sampled public expenditure records.
5. Gossip and cross-compare checkpoints across at least three independent witness operators.
6. Escalate any split-view or hash mismatch immediately to oversight auditors.

Never publish personal citizen data, sensitive credentials, or low-entropy document hashes vulnerable to preimage guessing on public ledgers.

---

## Whistleblowers and Bounded Emergency Powers

### Protected Whistleblower Architecture

Routine audits miss hidden operational failures that staff witness daily. A seven-stage pipeline moves reports through **confidential intake -> jurisdiction triage -> evidence preservation -> conflict-free assignment -> investigation -> substantiated resolution or referral -> anti-retaliation tracking**. Technical requirements include encrypted intake (drawing architectural lessons from SecureDrop and GlobaLeaks), strict identity isolation, chain-of-custody hashing, conflict screening to block implicated managers, and clear disclosures about actual statutory boundaries (such as the Whistleblower Protection Act, False Claims Act, IG Act, and state auditor rules). Interfaces must never promise absolute anonymity or legal immunity they cannot enforce.

### Bounded Emergency Authority

Catastrophic security events require fast containment without establishing permanent unchecked executive powers. Every emergency capability token must encode ten explicit properties (trigger, legal authority, narrow scope, hard expiration, evidentiary basis, review body, renewal procedure, appeal right, public/restricted disclosure, and restoration plan):

```json
{
  "authority_type": "emergency_containment",
  "incident_id": "incident_0042",
  "legal_authority_ref": "statute_sec_404_emergency_isolation",
  "authorized_scope": ["affected_service_17"],
  "permitted_action": "temporary_service_isolation",
  "expires_in_seconds": 21600,
  "renewal_requires_independent_review": true,
  "audit_required": true,
  "restoration_plan_required": true
}
```

Software tokens enforce operational boundaries but never confer legal authority absent underlying statutory or constitutional power.

### Privacy-Preserving Accountability and Appeals

Keep personal prompts, identity providers, compute quotas, and payment rails architecturally decoupled so administrative oversight cannot silently coalesce into mass surveillance. For adverse institutional decisions, enforce a six-stage appeals pipeline (**documented initial decision -> clear notice -> internal error correction -> independent external review -> administrative or APA 5 U.S.C. §§701-706 judicial remedy -> mandatory restoration**) staffed with real turnaround benchmarks.

---

## Evaluator Independence and Standards Anti-Capture

Financial audits alone cannot validate AI safety claims. Build a federated network of university, public, nonprofit, and commercial evaluation laboratories covering capability testing, autonomy bounds, software security, containment, formal proofs, hardware security, privacy, resilience, and migration portability.

Prevent evaluator capture through **pooled evaluation fees, random or rotating lab assignment, published methodologies, mandatory replication, held-out private test suites, conflict disclosures, and binding publication rights**. Separate five institutional roles cleanly: **Developer** (builds), **Evaluator** (tests), **Certifier** (assesses conformance), **Regulator** (enforces statute), and **Independent Review** (adjudicates disputes).

### Eight-Dimension Institutional Independence Test

Apparent multi-organization governance collapses if hidden dependencies remain shared. Audit every supposedly independent body across eight dimensions:

1. **Financial:** Verify which parties supply or can withhold the operating budget.
2. **Personnel:** Verify which bodies appoint, promote, or remove leadership.
3. **Technical:** Verify who controls compute clusters, software stacks, and signing keys.
4. **Legal:** Verify the exact statute or charter securing institutional authority.
5. **Informational:** Verify whether auditors can gather evidence without target permission.
6. **Operational:** Verify whether any single vendor can halt daily operations.
7. **Physical:** Verify who owns or leases facilities and hardware assets.
8. **Judicial:** Verify which external tribunal can enforce access or overturn abuses.

Apply the same discipline to standards bodies (remote accessible participation, royalty-free IP policies, technology-neutral performance specs, logged dissenting objections, and **at least two independent working implementations** before declaring a standard mature) and to nonprofits (stress-testing donor withdrawal reserves: losing a 35% donor on a $200,000/month burn with $1.2M in reserves creates a $70,000/month shortfall and 17.1 months of runway to adjust without yielding to donor demands).

---

## Eight Hostile Institutional Takeover Scenarios

Authorized tabletop and synthetic red-team drills should test institutional defenses regularly against eight adversarial scenarios.

| Scenario | Attack Vector | Layered Defense | Residual Risk |
| --- | --- | --- | --- |
| Dominant donor | 60% funder demands suppression of negative audit | Anti-suppression clauses, 6+ mo reserve, public disclosure | Donor exits and forces sharp scope cuts |
| Compromised executive | Director steers contracts to affiliated vendor | Conflict screening, segregated payment release, board removal | Collusion across multiple internal reviewers |
| Administrative overreach | Agency stretches narrow safety mandate to lawful compute | Explicit statutory bounds, data minimization, APA judicial review | Litigation can be slow and costly |
| Infrastructure cutoff | Cloud host alters terms to halt operations | Multi-provider portability, encrypted backups, migration drills | Upstream silicon supply chains remain concentrated |
| Captured evaluator | Testing lab buries failing safety results | Dual-lab replication, held-out tests, raw evidence retention | Shared methodological blind spots across labs |
| Hostile governance coup | Coordinated bloc packs board to privatize IP | Irrevocable open licenses, charitable asset locks, forkability | Operational disruption and legal expenses |
| Portal breach | Attackers alter public expenditure database | Signed checkpoints, 3+ external witnesses, isolated backups | Cannot reconstruct fraudulent entries never logged accurately |
| Abusive oversight AI | Automated fraud model flags innocent parties | Ban on auto-sanctions, mandatory human review, funded appeals | Human reviewers may rubber-stamp algorithmic scores |

---

## Open Accountability Platform and Phased Build

Much of this anti-capture architecture translates directly into modular open-source software deployable within months using PostgreSQL, TypeScript/Fastify, Open Policy Agent or Cedar, OpenID Connect/WebAuthn, SPIFFE/SPIRE, Sigstore/Rekor transparency logs, Open Contracting Data Standard (OCDS), and W3C PROV provenance schemas.

```
[Public Interfaces]    Spending explorer, FOIA/contract search, evaluation reports
        |
[Application Layer]    Procurement analysis, conflict screening, risk & appeal tracking
        |
[Verification Layer]   Digital signatures, Merkle checkpoints, policy enforcement
        |
[Structured Data]      17 normalized entities (Institution, Contract, Expenditure, Audit...)
        |
[Isolated Enclaves]    Air-gapped confidential whistleblower & investigative stores
        |
[Federated Witnesses]  3+ independent external checkpoint nodes & recovery mirrors
```

### Phased Rollout and Budget Tiers

- **Phase 1 (Months 0-3, $5k-$50k OSS prototype):** Ingest public AI procurement datasets ([USAspending.gov](https://www.usaspending.gov/), [SAM.gov](https://sam.gov/), state portals), normalize contractor graphs, track contract modifications, and link every summary figure directly to original source documents.
- **Phase 2 (Months 3-6, $50k-$250k grant):** Add signed expenditure events, Merkle checkpoints, independent witness verification tooling, and published cryptographic threat bounds.
- **Phase 3 (Months 6-24, $250k-$1.46M/yr scaled team):** Run cooperating agency pilots with physical-acceptance tracking, conflict screening, and federated recovery drills. Keep confidential whistleblower intake and live investigative records strictly isolated until full legal and security hardening completes.

### Measurable Verification KPIs

Track 100% source-document linkage on public records, reproducible signed-event verification across 3+ independent witnesses, demonstrated recovery from simulated node failure, measured false-positive rates on audited anomaly samples, zero unauthorized enclave access in scoped penetration tests, documented conflict reviews on all covered awards, appeal turnaround times, and quarterly funding concentration disclosures.

---

## Epistemic Status

| Claim Category | Status | Scope and Limits |
| --- | --- | --- |
| GAO Green Book internal controls, 18 U.S.C. §§207-208, APA §§701-706, FOIA/CPRA, Whistleblower Protection Act | Verified legal and audit standards | Case-specific scope, exemptions, and filing deadlines require specialized legal counsel |
| Cryptographic hash chains + independent witnesses for post-entry integrity | Established computer-security primitive | Guarantees tamper detection after logging, zero protection against entry-time fraud without physical/competitive audits |
| Exit-first anti-capture and 24-threat model | Architectural synthesis | Mitigates single-institution capture and board deadlock |
| Coordinated simultaneous multi-institution failure | Unresolved hard residual limit | If courts, agencies, auditors, and infrastructure hosts fail simultaneously, software alone cannot restore rule of law |
