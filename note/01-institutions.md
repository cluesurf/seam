# Institutional Architecture

Founding an institution to build safe, distributed technological infrastructure carries an immediate paradox. Creating a new centralized organization with sweeping control over standards, models, or computing capacity reproduces the concentration of power it is meant to solve. This chapter defines an institutional architecture built around **structural exit, forkability, triggered entity separation, and strict funding diversification**, ensuring that early engineering teams remain fast while mature institutions resist capture.

---

## Six Primary Objectives and Explicit Tensions

Every organizational choice is evaluated against six operational objectives rather than ideological orthodoxy.

| Objective | Operational Meaning | Primary Tension Axis |
| --- | --- | --- |
| Safety | Prevent individuals, institutions, and AI systems from exercising unchecked catastrophic capabilities | Open access can raise proliferation risk in offense-dominant domains |
| Access | Enable ordinary people to benefit from advanced intelligence regardless of wealth | Broad public provision requires sustainable financing and abuse controls |
| Autonomy | Preserve the ability to independently operate and modify technological systems | Shared safety baselines can constrain local customization |
| Ownership | Distribute meaningful ownership of automated productive infrastructure | Public ownership can concentrate state power while private ownership can concentrate capital |
| Accountability | Make consequential exercises of technological power independently reviewable | Oversight visibility can threaten personal privacy if unscoped |
| Resilience | Ensure the failure or corruption of one institution cannot compromise the wider ecosystem | Redundant institutions increase coordination overhead |

These tensions are permanent engineering and governance tradeoffs. Institutional policies must explicitly state how conflicts are weighed, reviewed, and revisited as evidence changes.

---

## Exit-First Anti-Capture Architecture

As analyzed in [gaps-and-fixes.md](gaps-and-fixes.md) (Gap 4), naive governance blueprints often rely on oversized 13-seat or 24-seat multi-stakeholder boards with intricate cross-category supermajorities. In practice, bloated early boards produce two failure modes:

1. **Bureaucratic paralysis:** Urgent security patches, protocol fixes, and research decisions stall in committee deadlock.
2. **Informal capture:** Formal seat ratios fail to stop capture executed through staff funding, working-group agenda control, or revolving-door hiring.

The architecture resolves this by shifting the primary anti-capture guarantee from **voice inside one institution** to **structural exit and forkability**:

```
VOICE-HEAVY MONOLITH (FRAGILE)               EXIT-FIRST ECOSYSTEM (RESILIENT)
+------------------------------------+       +------------------------------------+
| Single Foundation + 24-Seat Board  |       | Lean Technical Working Group       |
|  - Controls specs, code, and funds |       |  - Open-licensed specs & schemas   |
|  - High capture value for lobbies  |       |  - Reproducible test suites        |
|  - Committee deadlock on fixes     |       |  - Machine-checked formal proofs   |
+------------------------------------+       +-----------------+------------------+
                  |                                            |
        Captured or Frozen                           Forkable in Days
                  v                                            v
     Ecosystem stalls for years              +-----------------+------------------+
                                             | Independent Maintainers & Operators|
                                             |  - Competing implementations       |
                                             |  - Multiple funding channels       |
                                             |  - Separate legal entities on trigger
                                             +------------------------------------+
```

Three operational rules enforce exit-first governance:

- **Irrevocable open artifacts:** Every protocol specification, schema, conformance test vector, reference implementation, and formal proof ships under permissive open licenses so a captured standards body can be bypassed within days.
- **Lean early stewardship:** Early stages operate through small technical working groups with clear maintainers and public RFC processes. Heavy constitutional boards appear only once financial volume or formal regulatory authority actually creates capture pressure.
- **Auto-expiring emergency authority:** Any emergency operational override carries a hard cryptographic or statutory expiration timer requiring independent review for renewal.

---

## Entity Separation Matrix and Split Triggers

A mature ecosystem separates research, ownership, operations, evaluation, and policy across eight distinct functions. Creating eight legal entities on day one would consume capital on administrative overhead before validating a single line of code. Each function begins as a working group or external partnership and splits into an independent legal entity only when its **split trigger** is crossed.

| Entity | Primary Responsibility | Prohibited Control | Legal Split Trigger |
| --- | --- | --- | --- |
| Foundation | Shared mission, grants, trademarks, and public assets | Physical compute infrastructure or commercial monopolies | Annual grant or endowment volume exceeds $1M or multi-institution IP stewardship begins |
| Research institute | Scientific and systems engineering research | Exclusive commercial rights to public discoveries | Sponsored research grants or dedicated full-time lab staff require separate compliance |
| Standards organization | Vendor-neutral technical specifications and conformance suites | Exclusive commercial certification monopolies | At least three independent implementations require neutral multi-party stewardship |
| Compute cooperatives | Member-owned computing capacity and scheduling | Research conclusions or public policy authority | Capital deployment into physical hardware, colocation leases, or member equity begins |
| Commercial operators | Products, hosted deployments, and paid support | Foundational governance or standards veto | Paid commercial SLAs introduce product liability and customer contracts |
| Independent auditors | Safety, security, and financial evaluations | Ownership or operational control of audited systems | Required from the first external pilot via independent third-party contracts |
| Member associations | Representation of users, operators, and local communities | Unilateral operational or technical commit authority | Ecosystem surpasses 1,000 active external operators or regional chapters form |
| Legal advocacy group | Policy research, public comments, and legislative advocacy | Scientific evaluation outcomes or benchmark scores | Paid legislative lobbying approaches tax-exempt expenditure ceilings |

---

## Legal Structure Selection and Staged Evolution

Different legal forms trade administrative speed against funding eligibility, liability isolation, and mission lock.

| Legal Structure | Advantages | Structural Constraints |
| --- | --- | --- |
| Informal open-source project | Immediate start, minimal cost, zero corporate overhead | Weak institutional continuity, personal liability exposure, limited grant eligibility |
| Fiscal sponsorship | Receives charitable grants rapidly via an established host | Sponsor retains legal fiduciary oversight and charges an administrative fee |
| US 501(c)(3) nonprofit | Tax-deductible charitable and research funding, mission lock | Strict prohibition on candidate campaign intervention and statutory lobbying limits |
| US 501(c)(4) organization | Broad flexibility for legislative advocacy and policy work | Contributions are generally not tax-deductible |
| Cooperative | Democratic member ownership and distributed economic surplus | Higher capitalization and member-governance complexity |
| Public benefit corporation | Can raise institutional equity while stating a public mission | Investor return expectations can still override public goals |
| Conventional corporation | Fast commercial execution and clear operational authority | Fiduciary pressure prioritizes shareholder returns over public goods |

In the United States, the boundary between research and legislative advocacy carries strict legal rules. A 501(c)(3) organization may engage in limited lobbying (for example by electing the Section 501(h) expenditure test via IRS Form 5768), must never intervene in candidate elections, and must segregate federal grant funds from prohibited lobbying expenditures. Qualified nonprofit and tax counsel must review all entity documents before transferring funds, intellectual property, or employment contracts.

### Four-Stage Incremental Sequence

1. **Stage A: Independent Open-Source Project.** Validate the technical threat model, publish open specifications, and ship a working reference implementation with reproducible security tests.
2. **Stage B: Fiscal Sponsorship.** Accept early research grants and pay external security auditors without burning engineering time on standalone charity incorporation.
3. **Stage C: Independent Research Foundation.** Incorporate a dedicated nonprofit entity once annual funding, employee count, or trademark stewardship justifies formal bylaws, conflict controls, and grantmaking.
4. **Stage D: Federated Ecosystem Partners.** Spin out or partner with independent compute cooperatives, commercial service operators, accredited auditors, and legally separate policy advocacy entities.

---

## Founding Governance Safeguards

Anti-capture rules must be encoded in the founding charter rather than bolted on after an abuse scandal.

| Institutional Risk | Structural Protection |
| --- | --- |
| Authoritarian founder lock-in | No permanent unilateral founder veto over governance or specifications |
| Wealthy donor buys influence | Financial contributions confer zero automatic board seats or technical veto |
| Entrenched governing board | Fixed term limits, staggered elections, and mandatory cooling-off periods |
| Internal concealment of failures | Protected external reporting channels routed outside executive management |
| Corporate capture of standards | Open participation, royalty-free licensing, and multiple required implementations |
| Improper government pressure | Independent legal review, scope verification, and lawful disclosure procedures |
| Single-funder financial dependency | Revenue diversification targets and dedicated multi-month cash reserves |
| Privatization of shared assets | Irrevocable open licenses paired with charitable asset-lock clauses |
| Financially captive auditors | Independent audit-committee appointment and scheduled evaluator rotation |
| Hostile membership takeover | Defined eligibility periods, voting safeguards, and constitutional review |
| Permanent emergency powers | Hard automatic expiration timers requiring independent renewal review |
| Self-dealing procurement | Mandatory competitive bidding, conflict screening, and public award logs |
| Safety pretexts for censorship | Narrowly scoped risk criteria, reproducible evidence requirements, and appeals |

### Mature Board Design and Scope Boundary

Once an institution reaches Stage C or D maturity, an illustrative 13-seat governing board balances technical, legal, and community accountability without allowing any single constituency to form a majority:

- 3 Technical researchers
- 3 Community and operator representatives
- 2 Security specialists
- 2 Legal and civil liberties specialists
- 2 Infrastructure specialists
- 1 Independent financial expert

Selection procedures matter as much as seat counts. Crucially, the governing board owns **charter compliance, executive oversight, annual budget approval, and independent audits**, never routine engineering merges or urgent vulnerability patches. Ordinary operating decisions pass by simple majority. Constitutional amendments, asset transfers, and governance changes require a supermajority plus independent review.

### Constitutional Document Suite

| Document | Function | Visibility Class |
| --- | --- | --- |
| Articles of incorporation | Establish legal status and charitable purpose | Public |
| Bylaws | Define board selection, voting thresholds, and officer duties | Public |
| Foundational charter | Codify protected principles and exit-first commitments | Public |
| Conflict-of-interest policy | Require financial disclosure and mandatory recusal | Public policy, restricted filings |
| Intellectual-property policy | Mandate open licensing and prohibit asset privatization | Public |
| Financial transparency policy | Require quarterly spending and concentration reports | Public |
| Procurement policy | Enforce competitive vendor-neutral acquisition | Public |
| Whistleblower policy | Establish confidential intake and anti-retaliation rules | Public policy, confidential cases |
| Security disclosure policy | Govern coordinated vulnerability reporting and patch timelines | Public policy, restricted reports |
| Data protection policy | Enforce strict data minimization and retention limits | Public |
| Research integrity policy | Prevent sponsor suppression and require reproducible methods | Public |
| Safety evaluation policy | Define risk thresholds, red-teaming, and release gates | Public |
| Appeals policy | Provide independent review of consequential decisions | Public policy, restricted cases |
| Emergency powers policy | Define triggers, narrow scope, expiration, and restoration | Public |
| Dissolution policy | Guarantee remaining assets transfer to aligned public missions | Public |
| Executive succession policy | Eliminate single-person operational bottlenecks | Public summary, internal runbook |

---

## Founding Capabilities and Institutional Memory

An initiative spanning software containment, law, economics, and physical infrastructure requires eight complementary capabilities. Early phases rely on part-time contributors and specialized external advisors rather than eight full-time salaries.

| Role | Domain Focus | Initial Deliverable |
| --- | --- | --- |
| Technical founder | Distributed systems, capability security, developer tooling | Working reference implementation and open schemas |
| AI safety researcher | Capability evaluation, alignment, uplift testing | Threat model and reproducible evaluation methodology |
| Security engineer | OS isolation, sandboxing, adversarial testing | Externally enforced agent execution boundary |
| Nonprofit attorney | Tax-exempt governance, IP licensing, asset locks | Enforceable bylaws and fiscal sponsorship review |
| Public administration specialist | Procurement law, agency operations, grant compliance | Viable pilot specifications and authority analysis |
| Economist | Industrial organization, public finance, automation markets | Quantitative cost models and concentration metrics |
| Infrastructure engineer | Compute clusters, networking, power, colocation | Deployable portable infrastructure blueprints |
| Operations and partnerships lead | Grants, budgets, institutional coordination | Funding agreements and partner execution plans |

### Structured Institutional Memory

Substantive outreach fails when insights remain buried in personal inboxes. Maintaining structured, factual coordination records turns exploratory discussions into cumulative institutional knowledge while strictly prohibiting invasive psychological profiling or private political tracking.

```ts
interface InstitutionalRecord {
  recordId: string
  category:
    | "person"
    | "organization"
    | "relationship"
    | "conversation"
    | "research"
    | "opportunity"
    | "commitment"
    | "dependency"
    | "conflict"
    | "outcome"
  subjectName: string
  jurisdiction?: string
  publicRole?: string
  factualSummary: string
  sourceCitations: string[]
  disclosedConflicts: string[]
  ownerId: string
  deadlineIso?: string
  consentScope: "internal_coordination" | "public_attribution"
  updatedAtIso: string
}
```

### Existing Ecosystem Map

Before creating new bodies, map existing institutions to reuse standards, align working groups, and avoid duplicating mature efforts.

| Ecosystem Category | Relevant Existing Institutions |
| --- | --- |
| Open-source stewardship | [Linux Foundation](https://www.linuxfoundation.org/), [Apache Software Foundation](https://www.apache.org/), [Cloud Native Computing Foundation](https://www.cncf.io/), [OpenSSF](https://openssf.org/) |
| Open AI research and benchmarks | [AI Alliance](https://thealliance.ai/), [EleutherAI](https://www.eleuther.ai/), [Hugging Face](https://huggingface.co/), [Allen Institute for AI](https://allenai.org/), [MLCommons](https://mlcommons.org/) |
| Safety and capability evaluation | [METR](https://metr.org/), [Apollo Research](https://www.apolloresearch.ai/), [Center for AI Safety](https://www.safe.ai/) |
| Technical standards | [NIST](https://www.nist.gov/), [IETF](https://www.ietf.org/), [W3C](https://www.w3.org/), [Open Source Hardware Association](https://www.oshwa.org/), [Open Compute Project](https://www.opencompute.org/) |
| Digital rights and policy | [Mozilla Foundation](https://foundation.mozilla.org/), [Electronic Frontier Foundation](https://www.eff.org/), [Center for Democracy and Technology](https://cdt.org/), [Public Knowledge](https://publicknowledge.org/), [Federation of American Scientists](https://fas.org/) |
| Compute and cooperative models | [National AI Research Resource](https://nairrpilot.org/), [National Cooperative Business Association](https://ncbaclusa.coop/) |

Listing an institution indicates relevant technical or legal expertise, never an endorsement or confirmed partnership. Outreach should open around a concrete specification, threat model, or technical limitation rather than an abstract civilization-scale pitch.

---

## Funding Diversification and Startup Budgets

Concentrated funding creates practical capture even when formal governance looks independent.

| Funding Source | Primary Benefit | Structural Capture Risk |
| --- | --- | --- |
| Individual donations | Broad public legitimacy | Volatile cash flow |
| Philanthropic grants | Early risk-tolerant research capital | Drift toward foundation priorities |
| Government research grants | Multi-year technical funding | Administrative overhead and political shifts |
| University partnerships | Shared compute and academic talent | Indirect overhead and IP negotiation delays |
| Commercial memberships | Predictable operating revenue | Vendor pressure on standards and benchmarks |
| Paid technical support | Independent earned income | Engineering diversion into custom client work |
| Training and consulting | Rapid revenue generation | Dilutes public-good research focus |
| Cooperative member equity | Aligned distributed ownership | Slow initial capital formation |
| Endowment | Long-term institutional durability | High initial capital threshold |

### Financial Firewall Rules

- **Concentration ceiling:** Target a maximum of 20 to 25 percent of operating revenue from any single funder once the organization reaches sustainable scale. Early-stage projects may exceed this temporarily while disclosing the exact concentration ratio publicly.
- **Anti-suppression contract clauses:** Prohibit donors and sponsors from delaying, editing, or suppressing unfavorable technical evaluations or security findings.
- **Withdrawal reserve:** Maintain at least 6 months of operating expenses in liquid reserves so the organization can decline conflicted funding without halting operations.

### Reference Startup Budgets

| Operating Tier | Scope | Indicative Cost |
| --- | --- | --- |
| Stage A Lean Open-Source Prototype | Spec, reference gateway, formal model, public test suite | $5,000 to $50,000 direct costs plus contributor time |
| Stage B Fiscally Sponsored Research | 1 to 2 contributors, external audit, pilot support | $150,000 to $350,000 per year |
| Stage C Dedicated Founding Team | 3 FTEs ($480k), legal ($25k), compute ($30k), ops ($35k) | $570,000 per year ($47,500/mo, $855k 18-mo runway, $285k 6-mo reserve) |

---

## Initial Technical Contribution and 90-Day Plan

Institutions earn participation through verifiable engineering artifacts. The initial technical deliverable is an open specification and working implementation that separates AI reasoning from operational execution authority (detailed in [08-agent-security.md](08-agent-security.md)) and maps cleanly into existing frameworks such as the NIST AI Risk Management Framework.

| Specification Area | Required Enforceable Capability |
| --- | --- |
| Identity | Cryptographically identify each executing agent and session |
| Capabilities | Enumerate explicitly permitted actions, tools, and target resources |
| Delegation | Bound whether and how permissions may transfer to subagents |
| Resource limits | Enforce hard ceilings on compute, storage, rate, and financial spend |
| Authorization | Gate irreversible or boundary-crossing actions behind external approval |
| Execution | Isolate agent code from host filesystems, networks, and secrets |
| Observability | Emit tamper-evident structured records of consequential actions |
| Revocation | Invalidate active capability tokens within a bounded latency window |
| Recovery | Support state snapshots and rollback where technically feasible |
| Verification | Ship public adversarial tests and differential conformance checks |
| Interoperability | Operate across independent model providers and local runtimes |

### First 90 Days Execution Plan

| Window | Concrete Deliverables |
| --- | --- |
| Weeks 1 to 2 | Publish concise problem statement, create public repository, map existing agent security standards, define initial threat model, list explicit non-goals, inventory reusable open components |
| Weeks 3 to 4 | Define capability and permission schema, build baseline authorization gateway, implement isolated execution sandbox, write reproducible security tests, gather security engineer review, consult nonprofit counsel |
| Weeks 5 to 6 | Integrate 3+ model providers, enforce resource and spending caps, implement instant permission revocation, document trust assumptions and limits, open technical review threads in standards communities |
| Weeks 7 to 8 | Demonstrate end-to-end bounded agent workflow, invite external red-team review, publish test results alongside known failures, draft research funding brief, evaluate fiscal sponsors |
| Weeks 9 to 12 | Release v0.1 specification, publish reference implementation, commission independent review, collect pilot feedback from 2 to 5 external teams, publish governance proposal, decide whether standalone incorporation is warranted |

---

## Contingency Matrix and Verification Metrics

| Failure Scenario | Contingency Path |
| --- | --- |
| Research grants fail to materialize | Sustain a lean open-source project without premature staffing |
| Founding specialists unavailable | Narrow scope to authorization protocol and partner with existing OSS foundations |
| Tax-exempt status delayed or denied | Operate under fiscal sponsorship or a mission-locked commercial structure |
| Major labs refuse interoperability | Support open weights and local runtimes while publishing reference adapters |
| Standards bodies reject proposal | Publish open test vectors and document exact technical disagreements |
| Initial sandbox reveals bypasses | Disclose vulnerabilities transparently and tighten the threat model |
| Key contributor departs | Maintain complete operational documentation and distributed commit access |
| Existing institution solves the problem | Contribute engineering effort upstream rather than duplicating bureaucracy |
| Limited early adoption | Focus on concrete developer and public-agency pain points with measurable ROI |
| Regulatory rules shift | Obtain updated legal review and adapt compliance profiles |

### Initial Outcome Targets

| Metric | Initial Target |
| --- | --- |
| Supported independent model providers | 3 or more |
| Local self-hosted execution | Demonstrated end to end |
| Reproducible security test suite | Publicly executable in CI |
| Independent external technical reviewers | 3 or more |
| Undocumented privileged execution paths | Zero known within defined threat model |
| External pilot deployments | 2 to 5 teams |
| Financial and conflict disclosure | Quarterly once externally funded |
| Provider migration portability | Demonstrated workflow transfer without rewrite |

Institutional size is never a metric of success. A compact open standard adopted across competing organizations delivers more durable sovereignty than a large centralized bureaucracy.

---

## Epistemic Status

| Claim Category | Status | Scope and Limits |
| --- | --- | --- |
| US tax-exempt lobbying rules (501(c)(3) vs 501(c)(4), 501(h) election) | Verified legal framework | Specific filings and state registrations require qualified nonprofit counsel |
| Exit-first forkability over early board bloat | Architectural design grounded in open-source history | Reduces institutional capture risk but requires active downstream maintainers to remain credible |
| Entity separation triggers and 13-seat mature board | Proposed organizational design | Illustrative thresholds that must adapt to actual funding scale and jurisdiction |
| Startup budgets and 90-day milestones | Engineering planning estimates | Not market quotes or guaranteed funding timelines |
| Containment of arbitrary superintelligence via institutional design | Unresolved open problem | Institutions bound human operators and near-frontier systems but cannot guarantee control of arbitrary superintelligence (see [10-frontier-safety.md](10-frontier-safety.md)) |
