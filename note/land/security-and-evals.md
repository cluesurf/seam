# AI Security Research and Evaluation Landscape

Active independent evaluation labs, government testing institutes, provable agent-security architectures, and frontier lab governance commitments as of December 2026.

## 1. Independent Evaluation Institutes and Research Labs

| Organization | Type | Primary Focus | Recent Progress (2025–2026) |
| --- | --- | --- | --- |
| **UK AI Safety Institute (AISI)** | State-backed institute | Pre-deployment and post-deployment frontier evaluations, capability trend tracking | Published frontier AI trend reports documenting rapid doubling rates in autonomous coding, cyber, and biological task horizons, plus expanded international testing agreements |
| **US CAISI (NIST)** | Federal standards and eval center | Agent security standards, federal technical evaluation, interoperability | Launched AI Agent Standards Initiative (Feb 2026), NCCoE agent identity paper, `NIST AI 800-5` risk synthesis |
| **METR** | Independent research org | Autonomous capabilities, long-horizon software/cyber execution, loss-of-control and self-replication evals | Established benchmark task-horizon metrics widely cited by UK, US, and EU regulators to calibrate frontier thresholds |
| **Apollo Research** | Independent safety lab | Strategic deception, goal misgeneralization, and "scheming" evaluations | Demonstrated empirical tests for models hiding objectives or behaving differently under evaluation versus deployment |
| **MLCommons (AIRR)** | Industry + open engineering consortium | Standardized cross-industry safety and reliability benchmarks | Shipped **AILuminate** (v1.0 through Safety 1.2.1), specialized Jailbreak suites, and the **Candela** evaluation service giving buyers quantitative scorecards across closed and open models |
| **Frontier Model Forum (FMF)** | Industry coalition (Anthropic, Google, Microsoft, OpenAI, others) | Red-teaming methodologies, CBRN/cyber threat sharing, safety framework alignment | Coordinates shared threat indicators and voluntary lab practices, structurally bounded by member commercial incentives |

## 2. Architectural Agent Security Research

Through 2025 and 2026, systems security researchers began rejecting prompt-based filtering ("asking an LLM not to get tricked") in favor of deterministic capability and information-flow enforcement:

- **CaMeL (*CApabilities for MachinE Learning*, DeepMind & ETH Zurich, SaTML 2026):** Treats indirect prompt injection as a systems-architecture flaw caused by mixing trusted user instructions and untrusted external text in one token stream. CaMeL splits a privileged planner LLM (which only sees trusted user intent and writes a restricted control-flow program) from a quarantined reader LLM (which parses untrusted emails or web pages into typed values with zero tool access), tracking data provenance with OS-style capabilities to prevent unauthorized exfiltration. Evaluated on *AgentDojo*, it delivers provable policy enforcement without assuming model immunity.
- **OS and MicroVM Isolation Substrates:** Production coding-agent platforms increasingly wrap execution inside **Firecracker** microVMs, **gVisor**, **Kata Containers**, **seccomp-bpf**, or macOS Seatbelt / Linux Landlock sandboxes to isolate local filesystems and syscalls.
- **How these layers connect to Seam:** MicroVMs isolate the *operating system* around a subprocess, CaMeL isolates *control flow from untrusted data* inside the agent loop, and **Seam** governs the *cryptographic authority boundary* across tool calls, delegated subagent trees, atomic budgets, rolling cumulative human approvals, and tamper-evident receipts.

## 3. Frontier Lab Safety Frameworks

Major frontier labs maintain voluntary self-governance frameworks (**Anthropic's Responsible Scaling Policy**, **OpenAI's Preparedness Framework**, and **Google DeepMind's Frontier Safety Framework**) that map capability thresholds (CBRN, cyber offense, autonomous R&D, persuasion) to security and deployment safeguards.

- **What improved in 2025–2026:** Frameworks became more concrete on autonomous agent evaluations, internal security levels (RAND SL3+ against weight exfiltration), and external third-party pre-release testing by METR, Apollo, and UK AISI. Statutory laws in California (SB 53), New York (RAISE), and the EU (GPAI Code of Practice) now convert parts of these voluntary frameworks into legally mandatory disclosures and incident-reporting duties.
- **Structural weaknesses that remain:**
  1. **Black-box evaluation limits:** Isolated sandbox evals remain vulnerable to situational awareness and sandbagging unless evaluators get white-box weight access for adversarial capability elicitation.
  2. **Self-graded thresholds:** Without independent binding audit powers or pooled blind certifier assignment, labs retain wide discretion to redefine risk tiers when competitive pressure peaks.
  3. **Model-level vs deployment-level drift:** Evaluating base model weights says little about an agent wired into enterprise MCP servers, browser automation, and long-term memory stores.

## Pipeline Priorities for 2027

Across evaluation labs and systems security teams, four technical frontiers dominate the next 12 months: white-box elicitation protocols (adversarial fine-tuning to measure true capability ceilings), standardized agent-evaluation harnesses covering multi-step tool misuse, credential-broker architectures removing raw API keys from agent runtimes, and machine-checked verification of policy enforcement kernels.
