# Technical Standards and Specifications Landscape

Status of active standards bodies, agent protocols, identity specifications, and provenance frameworks as of December 2026.

## 1. NIST and the Center for AI Standards and Innovation (CAISI)

Operating inside the US National Institute of Standards and Technology, **CAISI** (the restructured US federal AI standards hub succeeding the US AI Safety Institute framing) pivoted sharply toward autonomous agents in early 2026.

- **AI Agent Standards Initiative (launched February 17, 2026):** Moves federal technical work beyond static chatbot guidance (NIST AI RMF) to autonomous multi-step agents executing real tool calls. Organized around three pillars: industry-led international standards alignment, community-led open-source protocols (with NSF *Pathways to Enable Secure Open-Source Ecosystems*), and targeted security and identity research.
- **Early 2026 milestones:** CAISI issued its Request for Information on secure AI agent deployment in January 2026 (`NIST-2025-0035`). On February 5, 2026, the National Cybersecurity Center of Excellence (NCCoE) published its concept paper on *Software and AI Agent Identity and Authorization*, mapping OAuth, OpenID Connect, and SPIFFE/SPIRE to non-human identity (NHI). Spring 2026 listening sessions fed into summary risk findings (`NIST AI 800-5`).
- **Practical weight and pipeline:** Output remains voluntary, yet federal contracting offices, financial institutions, and healthcare compliance teams routinely copy NIST baselines straight into procurement requirements. Working groups are now drafting concrete NHI and delegation profiles.

## 2. Linux Foundation Agentic AI Foundation (AAIF): MCP and A2A

Both dominant agent interoperability protocols converged under the **Linux Foundation's Agentic AI Foundation (AAIF)**, splitting the stack along a clean boundary:

- **Model Context Protocol (MCP):** Governs *agent-to-tool* connections (tools, resources, prompts). For HTTP transports, MCP specifies an OAuth 2.1 authorization architecture incorporating RFC 6750 (Bearer Tokens), RFC 8414 (Authorization Server Metadata), RFC 9728 (Protected Resource Metadata), RFC 7591 (Dynamic Client Registration), and RFC 8707 (Resource Indicators). For local `stdio` transports, transport-level authorization remains optional and commonly relies on ambient environment variables.
- **Agent2Agent (A2A) Protocol:** Governs *agent-to-agent* delegation over HTTP(S), JSON-RPC, and SSE. Independent agents advertise metadata, capabilities, and auth schemes via `/.well-known/agent-card.json` and coordinate task states (`working`, `input required`, `completed`).
- **Open security gap across AAIF:** Cross-protocol A2A-to-MCP chains suffer from strictness mismatches and confused-deputy risks when upstream A2A delegations drop PKCE or omit strict RFC 8707 audience binding. Neither MCP nor A2A defines atomic cross-tree spending budgets, rolling cumulative approval thresholds, `tools/list` schema-digest pinning, or offline-verifiable hash-chained execution receipts.

## 3. OWASP GenAI Security Project and Agentic Security Initiative

OWASP moved rapidly from LLM prompt lists to dedicated agentic threat engineering:

- **OWASP Top 10 for Agentic Applications (`ASI01`–`ASI10`):** Peer-reviewed catalog covering Agent Goal Hijack (`ASI01`), Tool Misuse and Exploitation (`ASI02`), Agent Identity and Privilege Abuse (`ASI03`), Agentic Supply Chain Compromise (`ASI04`), Unexpected Code Execution (`ASI05`), Memory and Context Poisoning (`ASI06`), Insecure Inter-Agent Communication (`ASI07`), cascading failures (`ASI08`), auditability/transparency gaps, and weak human oversight.
- **Companion guides:** Includes *Securing Agentic Applications* (architectural patterns for LangGraph, CrewAI, AutoGen, and LangChain), the **OWASP Agentic Skills Top 10 (`AST10`)** targeting plugin and skill marketplaces, dedicated **MCP Security Guidance**, and deliberately vulnerable sample agents for red-team training.

## 4. ISO/IEC 42000 Management and Audit Series

Developed by **ISO/IEC JTC 1/SC 42**, this triad is becoming the global enterprise audit template (analogous to ISO 27001 for information security):

| Standard | Published | Target Audience | Scope |
| --- | --- | --- | --- |
| **ISO/IEC 42001** | December 2023 | Developers and deployers | Certifiable AI Management System (AIMS) with 38 controls across 9 Annex A objectives |
| **ISO/IEC 42005** | May 2025 | System owners and governance teams | Structured guidance for AI System Impact Assessments across individuals, groups, and society |
| **ISO/IEC 42006** | 2025 | Third-party auditors and registrars | Competence and process requirements (extending ISO/IEC 17021-1) for certifying ISO 42001 compliance |

**Limit to watch:** Like SOC 2 and ISO 27001, ISO 42001 certifies organizational *processes* rather than proving technical runtime safety or stopping prompt injection.

## 5. Identity and Provenance Standards

- **IETF and SPIFFE/SPIRE:** IETF working drafts are extending OAuth 2.1 token exchange and capability delegation for autonomous workloads, while CNCF's **SPIFFE/SPIRE** provides cryptographic workload identity without requiring a centralized global human registry.
- **OpenSSF and SLSA:** The Open Source Security Foundation publishes guidance for AI-generated code and AI-accelerated vulnerability discovery, pairing with **SLSA** reproducible build levels and **Sigstore** cryptographic signing to verify software supply chains.
- **C2PA and Content Credentials:** Cross-industry cryptographic provenance metadata embedded in images, audio, and video to record origin and editing history. Adoption is accelerating under EU AI Act Article 50 synthetic-content marking deadlines (August–December 2026), though metadata stripping on social platforms remains a recurring operational weakness.

## Key Open Holes in Standards Today

1. **No standardized local `stdio` enforcement:** Most coding agents run local MCP servers over `stdio` with ambient laptop secrets and zero capability attenuation.
2. **No atomic resource accounting standard:** OAuth scopes authorize *access*, not strict `committed + reserved + available` dollar/compute caps across delegated subagent trees.
3. **No machine-checked conformance suites:** Standards are published as English PDFs rather than executable adversarial vector suites paired with formal verification kernels.
