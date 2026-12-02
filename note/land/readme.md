# Global AI Security and Governance Landscape

A verified map of who is building what across AI security, evaluation, technical standards, legislation, open compute, biosecurity, and formal verification as of December 2026.

## Files in This Dossier

- [standards-and-specs.md](standards-and-specs.md) covers NIST CAISI, ISO/IEC 42001/42005/42006, OWASP Agentic Top 10, Linux Foundation AAIF (MCP and A2A), IETF agent auth, C2PA, SLSA, and OpenSSF.
- [security-and-evals.md](security-and-evals.md) covers METR, Apollo Research, UK AISI, US CAISI, MLCommons AILuminate, Frontier Model Forum, DeepMind CaMeL, and frontier lab safety frameworks.
- [policy-and-laws.md](policy-and-laws.md) covers the EU AI Act GPAI enforcement rollout, US federal EO 14365 and congressional preemption deadlock, US state statutes (CA SB 53, NY RAISE, CO SB 26-189, TX TRAIGA), Council of Europe CETS 225, the UN Independent International Scientific Panel on AI, and China CAC/TC260.
- [open-and-compute.md](open-and-compute.md) covers OSAID 1.0, AllenAI OLMo, EleutherAI, the AI Alliance, Hugging Face, NSF NAIRR-OC, and EuroHPC AI Factories.
- [bio-and-defense.md](bio-and-defense.md) covers IBBIS Common Mechanism DNA screening, DARPA AIxCC autonomous cyber defense, DARPA TRACTOR C-to-Rust migration, and the Lean FRO.

## Snapshot as of December 2026

| Domain | Center of Gravity | What Exists Now | What Is Still Missing |
| --- | --- | --- | --- |
| **Agent protocols** | Linux Foundation AAIF (MCP, A2A), NIST CAISI (AI Agent Standards Initiative, Feb 2026), OWASP Agentic Top 10 | Transport OAuth 2.1 on HTTP MCP, A2A Agent Cards, threat taxonomies (`ASI01`–`ASI10`) | Local `stdio` authorization is still optional, cross-protocol A2A-to-MCP token attenuation is fragmented, and almost no implementations carry atomic tree budgets or machine-checked proofs |
| **Prompt injection and runtime safety** | DeepMind/ETH CaMeL (SaTML 2026), OS microVMs, lab RLHF/RSPs | Control-flow vs data-flow separation inside interpreters (`CaMeL`) | Standardized external execution gateways with durable restart state, rolling salami thresholds, parameter-bound human approvals, and tamper-evident receipt chains |
| **Frontier evaluations** | UK AISI, US CAISI, METR, Apollo Research, MLCommons AILuminate | Autonomous horizon tracking, scheming evals, standardized commercial scorecards (`AILuminate`, `Candela`) | Mandatory white-box capability elicitation against eval sandbagging and pooled blind certifier rotation without vendor pay-to-play |
| **Regulation and law** | EU AI Office (enforcement live Aug 2026), CA SB 53, NY RAISE, CO SB 26-189, TX TRAIGA, China CAC/TC260, CoE CETS 225, UN Scientific Panel | Frontier transparency/incident reporting in EU/CA/NY, ADMT rules in CO, binding CoE treaty ratified by EU (May 2026), TC260 agent guidelines | Federal US statutory clarity (EO 14365 carved out state procurement while Congress deadlocked on preemption), machine-verifiable procurement acceptance tests |
| **Open intelligence and compute** | OSI OSAID 1.0, AllenAI OLMo, EleutherAI, AI Alliance, NSF NAIRR-OC, EuroHPC AI Factories | Full-open training recipes, public research compute pilots scaling to permanent operations | Financially durable non-hyperscaler compute cooperatives resilient to below-cost cloud credits and 5–7 year grid queues |
| **Physical bio and cyber defense** | IBBIS `Commec`, DARPA AIxCC, DARPA TRACTOR, Lean FRO, OpenSSF | Free open DNA screening (`Commec`), autonomous cyber patching demos (Team Atlanta / Trail of Bits / Theori), automated C-to-Rust, Lean 4 automation (`grind`) | Benchtop DNA printer attestation, structural memory-safety deployment across legacy OT/hospitals, differential Lean-to-runtime conformance across critical tools |

## Where Seam Fits Without Duplicating Existing Bodies

Seam does not compete with NIST, ISO, OWASP, LF AAIF, or CaMeL. Each solves a different slice of the stack:

- **NIST CAISI, ISO 42001, and OWASP** define risk taxonomies, organizational controls, and identity principles. Seam supplies a concrete, runnable local reference engine (`code/`) and formal invariants (`code/proof/Seam/`) that satisfy `ASI01`–`ASI10` and NIST NHI goals directly.
- **MCP and A2A (Linux Foundation AAIF)** standardize transport wiring and HTTP OAuth 2.1. Seam closes the gaps they leave open today: local `stdio` enforcement, strict subagent capability attenuation, atomic budget conservation across agent trees, rolling salami approval thresholds, `tools/list` schema pinning, and hash-chained offline-verifiable receipts.
- **DeepMind CaMeL** separates trusted control flow from untrusted data *inside* an agent runtime. Seam enforces capability permits, resource budgets, and parameter-bound human approvals *outside* the agent at the OS/tool boundary. The two layers compose directly.
- **Lean FRO and DARPA TRACTOR** scale formal verification and memory-safe migration. Seam applies pure Lean 4 (`0 sorry`, `0 custom axioms`, `#print axioms` audited) straight to an AI agent authorization kernel.
