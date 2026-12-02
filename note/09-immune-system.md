# Technological Immune System

Building distributed defensive infrastructure capable of detecting, verifying, communicating, and containing technological threats across independent organizations without creating a global surveillance or censorship apparatus.

[08-agent-security.md](08-agent-security.md) establishes authorization boundaries inside defender-controlled machines (Boundary A). It explicitly notes that attackers running unrestricted models on private hardware (Boundary B) will never install a defender's gateway. Protecting society against Boundary B adversaries requires hardening target systems directly, accelerating vulnerability remediation, securing software and physical supply chains, and coordinating distributed incident response while guaranteeing that defensive networks can never turn against lawful speech, privacy, or local autonomy.

---

## 1. Ten Functional Layers and Institutional Separation

Biological immunity offers a diagnostic vocabulary, particularly for its two systemic failure modes: **autoimmune disease** (defensive machinery attacking legitimate activity) and **immunodeficiency** (small communities lacking access to baseline defenses). To prevent both, the defensive architecture splits into ten replaceable layers distributed across independent institutions.

| Layer | Responsibility | Independent Operators |
| --- | --- | --- |
| 1. Prevention | Hardening, memory safety, patching, baseline controls | Local operators, open-source maintainers |
| 2. Observation | Authorized local telemetry collection | Local infrastructure owners |
| 3. Detection | Pattern matching and anomaly identification | Local sensors, competing defensive tools |
| 4. Verification | Corroborating observations into justified assessments | Independent labs, sector response teams |
| 5. Communication | Distributing signed, evidence-backed advisories | Federated threat intelligence nodes |
| 6. Coordination | Organizing multi-party response and recalls | Sector ISACs, CERTs, emergency managers |
| 7. Containment | Narrowly scoped local isolation and patching | Resource owners and lawful operators |
| 8. Recovery | Backup restoration and continuity of essential services | Local operators, resilience hubs, utilities |
| 9. Adaptation | Updating signatures, patches, and formal checks | Defensive researchers, standards groups |
| 10. Governance | Auditing, privacy enforcement, appeals, sunsets | Independent auditors, courts, oversight boards |

Every layer is independently replaceable so no organization depends on one security vendor or one central coordinator.

---

## 2. Anti-Autoimmune Architecture

A civilization-wide threat-monitoring network carries an acute structural danger: once a centralized emergency blocklist or remote disable channel exists, political or commercial pressure reliably expands it from malware to dissent, competitors, or unfavored research (see [gaps-and-fixes.md](gaps-and-fixes.md), Gap 8).

### Hard Decoupling of Detection from Enforcement

Detection systems never hold remote execution or blocking authority over participating networks. Threat feeds publish **signed, reproducible evidence indicators** (CVE proofs, exploit signatures, compromised package digests, verified incident records), never executable kill-switch commands.

```text
  [1. Local Observation]     Raw telemetry stays inside owner boundary
            |
            v
  [2. Evidence Artifact]     Minimized, signed, reproducible indicator (CVE / hash / trace)
            |
            v
  [3. Independent Verification] Multiple competing feeds corroborate or dispute
            |
            v
  [4. Local Policy Decision] Resource owner decides whether to block, patch, or ignore
            |
            v
  [5. Bounded Intervention]  Time-limited local mitigation with automatic TTL
            |
            v
  [6. Review & Contestation] Public correction, signed withdrawal, and appeal record
```

### Twelve Non-Negotiable Anti-Autoimmune Invariants

| Invariant | Enforceable Requirement |
| --- | --- |
| Local sovereignty | Operators retain unilateral control over their machines and local blocklists |
| No universal kill switch | Zero global credentials or remote shutdown channels exist in the protocol |
| Evidence before intervention | Consequential advisories require reproducible technical evidence |
| Multiple competing feeds | Clients subscribe to diverse independent publishers and compare disagreements |
| Automatic expiration | Emergency indicators and restrictions carry short mandatory TTLs |
| Proportionality | Mitigations target specific verified artifacts or versions, never broad classes |
| Privacy minimization | Raw personal communications and internal records remain local by default |
| Contestability | Affected publishers and users have rapid formal dispute and correction channels |
| Correction propagation | Signed withdrawals and amendments propagate across federation peers |
| Reversibility | Systems favor reversible quarantines and staged rollouts over permanent blocks |
| Accountability | Consequential defensive actions generate independently reviewable logs |
| Non-discrimination | Risk indicators reflect verifiable technical hazards, never personal or political identity |

### Why Defensive AI Cannot Auto-Enforce Every Alert

Even highly accurate automated detectors fail as autonomous enforcers when genuine attacks are rare relative to normal traffic. Consider a simplified base-rate calculation across 100,000 events with 0.1% true threat prevalence (100 real threats, 99,900 benign events) and a detector achieving 99% sensitivity and 99% specificity:

| Outcome | Count | Formula |
| --- | --- | --- |
| True alerts | 99 | `100 * 0.99` |
| False alerts | 999 | `99,900 * 0.01` |
| Positive predictive value | **9.0%** | `99 / (99 + 999)` |

Over nine out of ten alerts are false positives. Converting automated suspicion directly into account freezes, financial blacklists, or service shutdowns inflicts systematic autoimmune harm. Automated defensive AI therefore operates inside Keel capability boundaries: autonomous for reading advisories and preparing patches in staging, human-approved or tightly pre-scoped for any production state change.

---

## 3. Federated Threat Intelligence Protocol

Threat sharing operates as an interoperable peer federation layered over established standards (`STIX 2.1`, `TAXII 2.1`, `CVE`, `CWE`, `CVSS`, `EPSS`, `CSAF`, `OpenVEX`, `OCSF`, `TLP 2.0`, `W3C PROV`). Nodes establish explicit bilateral or sector-level peer trust without centralizing telemetry.

### Separating Four Distinct Objects

The protocol strictly refuses to collapse four distinct epistemological states into a single alert record:
1. **Observation:** A specific signal recorded in a local domain.
2. **Evidence:** Reproducible artifacts (digests, packet captures, minimal proofs of concept, build logs) supporting a claim.
3. **Assessment:** A signed interpretation with explicit confidence, scope, and status (`unverified`, `corroborated`, `confirmed`, `disputed`, `withdrawn`). Multiple peers may publish conflicting assessments, and the protocol preserves minority views.
4. **Intervention:** A locally authorized protective action taken by a resource owner.

```ts
export interface DefensiveEvent {
  version: "1.0"
  id: string
  issuer: string
  trustDomain: string
  category:
    | "cybersecurity"
    | "agentSecurity"
    | "supplyChain"
    | "infrastructure"
    | "publicHealth"
    | "productSafety"
    | "financialIntegrity"
    | "researchIntegrity"
  assessment: {
    severity: "low" | "medium" | "high" | "critical"
    confidence: number
    status: "unverified" | "corroborated" | "confirmed" | "disputed" | "withdrawn"
  }
  observedAt: string
  publishedAt: string
  expiresAt: string // mandatory TTL to prevent permanent stale blocks
  evidenceDigests: string[]
  affectedResources: string[]
  recommendedMitigations: string[]
  distributionPolicyId: string
  supersedes?: string
}

export interface AgentSecurityObservation {
  version: "1.0"
  id: string
  sourceDomain: string
  category:
    | "authorizationFailure"
    | "resourceAnomaly"
    | "integrityFailure"
    | "revocationViolation"
    | "accountingMismatch"
  observedAt: string
  affectedCapabilityClass: string
  confidence: number
  severity: "low" | "medium" | "high" | "critical"
  sanitizedEvidenceDigests: string[]
  distributionPolicyId: string
}
```

### Defending Against Intelligence Poisoning and Correction Failures

Malicious actors can inject false warnings to disrupt competing software projects or businesses. Countermeasures include cryptographic issuer authentication, multi-party corroboration thresholds before automated prioritization, rate limits, mandatory evidence digests, short expirations, and signed correction workflows (`Original warning -> Dispute -> Independent review -> Signed withdrawal -> Peer acknowledgment -> Local remediation`). Because distributed alerts cannot always be recalled from offline nodes, initial disclosure stays strictly minimized.

---

## 4. Local-First Privacy and Shared Community Defense

### Privacy-Preserving Telemetry

Raw system logs, private prompts, customer databases, and personal communications remain inside the local environment. Only sanitized indicators, vulnerability identifiers, or explicitly authorized summaries cross federation boundaries.

| Data Category | Default Federation Policy |
| --- | --- |
| Public vulnerability identifiers and artifact hashes | Freely shareable |
| Sanitized defensive signatures and agent anomaly classes | Shareable under explicit TLP/distribution policy |
| Organization-level aggregate statistics | Policy-controlled with differential privacy where viable |
| Internal network layouts and OT configurations | Locally retained and strictly restricted |
| Personal communications, prompts, customer tables | Excluded from routine federation |
| Authentication credentials and private keys | Never distributed |

Privacy-enhancing technologies (differential privacy, secure aggregation, private set intersection, selective disclosure, confidential computing) strengthen specific exchanges, yet each carries documented leakage vectors (gradient inversion in federated learning, metadata correlation, hardware trust assumptions) and requires a deployment-specific privacy threat model. Ordinary telemetry carries short default retention windows (for example, 30 days diagnostic, 90 days security summaries) unless preserved for a documented incident.

### Solving Immunodeficiency via Community Security Centers

Municipalities, schools, hospitals, cooperatives, and small firms rarely afford dedicated security engineering teams. Open-source defensive stacks (Wazuh, Zeek, Suricata, Falco, osquery, MISP, OpenCTI, TheHive, Trivy, OpenBao, WireGuard, Sigstore, Open Policy Agent) provide a zero-license baseline, supported by regional shared defensive centers.

An illustrative regional center staffed by 12 specialists (security director, four engineers, four analysts, two incident responders, one educator) plus infrastructure, legal cover, and independent audits costs roughly **$2.6M/year** ($13,000/year averaged across 200 member organizations before grants). Member organizations retain full ownership of their networks and grant only contractually scoped access.

---

## 5. Supply-Chain, Physical, Biological, and Epistemic Defense

Defending against Boundary B adversaries requires hardening every physical and digital substrate they might target.

### Software Supply-Chain Integrity

A ten-stage lifecycle binds deployed code to verifiable provenance using `SLSA`, `in-toto`, `Sigstore`, `Rekor`, `SPDX`/`CycloneDX` SBOMs, `OSV`, and reproducible builds: authenticated source -> reviewed diffs -> pinned dependencies -> isolated build -> SBOM -> signed provenance -> independent verification -> authorized deployment -> continuous advisory matching -> rapid remediation. Signatures establish build provenance and integrity under stated key assumptions; they never prove code is bug-free, making memory-safe languages, fuzzing, and public-interest maintenance funding for critical volunteer libraries indispensable.

### Critical Infrastructure and Physical Resilience

Enterprise IT patterns cannot be copied blindly onto operational technology (OT). Industrial boundaries maintain strict separation between corporate networks, mediated data diodes or gateways, qualified OT control systems, and independent physical safety interlocks. General-purpose defensive AI receives read-only telemetry from industrial environments and never directly rewrites PLC control logic.

Digital defense also fails if electricity, water, or communications collapse:
- **Electrical resilience:** Local renewable generation, battery storage, islandable microgrids engineered with utilities and FERC/NERC reliability rules, spare transformers, and manual fallback procedures (as an illustrative planning figure, backing a 50 kW critical community load for 24 hours at 80% usable depth of discharge requires ~1,500 kWh nominal storage, roughly $900K installed before site engineering).
- **Water and communications:** Safe Drinking Water Act resilience assessments, backup power for treatment pumps, multi-carrier diverse backhaul, community fiber, licensed emergency radio, satellite fallback, and offline-first local document mirrors.
- **Community resilience hubs:** Libraries or public buildings outfitted with backup power, local compute, offline emergency directories, and accessible alerts ($500K-$1.9M illustrative capital retrofit).

### Biological Risk and Physical Choke Points

Biological hazards propagate independently of digital networks, so software gateways alone cannot contain them. Primary defenses operate at physical choke points and public-health institutions:
- Mandatory **nucleic-acid synthesis screening** and customer verification at commercial DNA/RNA synthesis providers (effective even if biological design weights leak openly).
- Accredited laboratory confirmation, biosafety controls, clinical reporting, wastewater/environmental surveillance, medical countermeasure stockpiles, and healthcare surge capacity coordinated through existing public-health agencies (CDC, HHS ASPR, BARDA, state/county health departments, WHO).
- Strict legal and technical firewalling of public-health data from law enforcement, advertising, employment, and political profiling so disease surveillance never mutates into universal population tracking.

### Scientific Verification, Provenance, Financial, and Robotics Safeguards

- **Scientific verification (`R0-R7`):** AI lowers the cost of generating plausible-looking false claims, so society must lower the cost of verification via open artifact archives (Zenodo, RO-Crate, Software Heritage), reproducible compute pipelines (Nix, Nextflow, CWL), formal proofs (Lean, Rocq, Isabelle), and **independent replication markets** that pay evaluators identically whether a claim confirms or fails.
- **Information provenance:** Separate five distinct questions: publisher identity (signatures), integrity (digests), time (RFC 3161 timestamps), lineage (`C2PA`, `W3C PROV`), and factual truth (independent investigation). Protect unsigned, anonymous, and pseudonymous speech as lawful defaults; never require authenticity certificates to speak publicly.
- **Financial resilience:** Combine local Keel payment authorization with inter-institutional reconciliation and consumer dispute channels while banning opaque shared algorithmic blacklists that lock individuals out of banking without due process.
- **Robotics safety coordination (`PhysicalSafetyIncident`):** Distribute signed manufacturer safety bulletins and recall notices across operators so each owner updates local safety controllers under ISO 10218 / IEC 61508 without exposing remote control channels into field machinery.

---

## 6. Defensive Charter and Autoimmune Health Metrics

### Defensive Technology Charter (Governance Principles)

1. **Computational autonomy:** Individuals retain the right to operate general-purpose computers and local AI models.
2. **Private information:** Participating in defensive networks never authorizes bulk collection of personal activity.
3. **Bounded authority:** Detection and rating systems hold zero inherent enforcement power over external assets.
4. **Proportionate intervention:** Mitigations stay narrowly scoped to documented technical threats.
5. **Contestability:** Every consequential classification provides review, correction, and appeal pathways.
6. **Institutional independence:** Operators can switch defensive providers and federation peers freely.
7. **Freedom of inquiry:** Defensive infrastructure never suppresses lawful scientific, journalistic, or political inquiry merely because conclusions are disputed.
8. **Emergency limitations:** Extraordinary measures require legal authority, narrow scope, review, and automatic sunset timers.

### Measuring Autoimmune Harm

A defensive network that tracks only blocked attacks systematically drifts toward over-blocking. Every participating federation measures and publishes eight counter-metrics:

| Autoimmune Health Metric | Operational Question Measured |
| --- | --- |
| False accusation rate | Share of published assessments later disputed or withdrawn |
| Wrongful restriction rate | Legitimate services or packages disrupted by erroneous advisories |
| Appeal resolution latency | Median and p95 time to adjudicate and reverse an erroneous listing |
| Telemetry collection volume | Growth in per-node shared data fields over time |
| Emergency rule lifespan | Share of temporary emergency policies expired on schedule vs extended |
| Feed concentration (HHI) | Share of participants relying on a single threat publisher |
| Correction propagation rate | Fraction of peers applying a signed withdrawal within target SLA |
| Disparate impact audit | Whether small or independent operators face disproportionate false blocks |

---

## 7. Epistemic Status and Open Limits

| Claim or Component | Epistemic Class | Scope and Remaining Limits |
| --- | --- | --- |
| Base-rate false-positive scaling (9.0% PPV at 0.1% prevalence, 99%/99% detector) | **Formal result** | Direct consequence of Bayes' theorem; holds whenever true attacks are rare |
| Existing open security tools (STIX/TAXII, Sigstore, SLSA, Wazuh, Zeek, OSV, C2PA) | **Tested implementation** | Production-proven components needing interoperable federation and correction layers |
| `DefensiveEvent` federation protocol and signed withdrawal workflow | **Engineering design** | Proposed interoperability layer; requires multi-organization pilot validation |
| Regional community security center ($2.6M/yr) and hub ($500K-$1.9M) budgets | **Economic model** | Order-of-magnitude US planning figures sensitive to staffing and site utility work |
| Defensive Technology Charter and public-sector pilot pathways | **Institutional proposal** | Voluntary governance norm unless enacted via procurement contracts or statutes |
| Offense-defense asymmetry in novel zero-days and bio-hazards | **Open problem** | Fast detection and patching narrow the window but cannot guarantee zero-loss defense against every novel exploit |
| Cross-sector cascading failures and physical supply shortages | **Open problem** | Digital coordination accelerates response, while physical recovery still requires spare hardware, energy, and trained crews |
| Coordinated institutional corruption or non-cooperating jurisdictions | **Open problem** | Federation and local sovereignty preserve resilience under partial defection, not universal compliance |
