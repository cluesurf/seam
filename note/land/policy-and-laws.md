# Global AI Policy and Legislation Landscape

Active statutes, executive actions, international treaties, and regulatory timelines as of December 2026.

## 1. European Union: EU AI Act Enforcement Is Live

The EU AI Act has moved from drafting into active regulatory enforcement by the European Commission's **AI Office**:

- **July 10, 2025:** Publication of the final voluntary **General-Purpose AI (GPAI) Code of Practice**, drafted with over 1,400 stakeholders across three chapters covering Copyright, Transparency, and Safety and Security (for systemic-risk models exceeding `10^25` FLOPs).
- **August 2, 2025:** Legal obligations under Articles 53–55 for GPAI providers took effect (technical documentation, copyright compliance, training-data summaries, and systemic-risk controls).
- **August 2, 2026:** Full **EU AI Office enforcement and penalty powers** activated alongside **Article 50 transparency rules** (synthetic media marking, deepfake labeling, chatbot disclosure). The AI Office began issuing formal requests for information (RFIs) to major foundation model providers to verify Code adherence.
- **Upcoming milestones:** December 2, 2026 marks the transitional deadline for pre-existing generative systems to meet Article 50(2) synthetic-content marking rules, and August 2, 2027 is the final compliance deadline for legacy GPAI models placed on the market before August 2, 2025.

## 2. United States: Federal Preemption Clash vs Active State Statutes

US AI governance in late 2026 is defined by sharp friction between White House preemption efforts, congressional gridlock, and an active wave of enacted state laws.

### Federal Executive and Congressional Picture
- **Executive Order 14365 (December 11, 2025):** Titled *Ensuring a National Policy Framework for Artificial Intelligence*, EO 14365 followed America's AI Action Plan to oppose state-by-state AI regulation. It created a **DOJ AI Litigation Task Force** to challenge state AI statutes under the Dormant Commerce Clause and federal preemption, and directed the Department of Commerce to condition remaining non-deployment **BEAD** broadband funds on states refraining from enforcing "onerous" AI rules. Crucially, the EO carved out narrow areas including **state procurement**, certain data-center infrastructure rules, and child safety.
- **Congressional deadlock:** Attempts to attach sweeping state AI law moratoriums or preemption riders to budget reconciliation packages and the NDAA failed due to bipartisan pushback. Narrow single-issue bills (such as non-consensual synthetic imagery protections) advance, while comprehensive federal AI legislation and broad preemption remain stalled. Because an executive order cannot unilaterally repeal state statutes, enacted state laws remain active unless struck down in court or preempted by Congress.

### Major Enacted US State Laws (2025–2026)

| Statute | Status | Target | Base Obligations |
| --- | --- | --- | --- |
| **California SB 53 (TFAIA)** | Signed Sept 29, 2025, active | Large frontier developers (`>10^26` training ops and `$500M+` annual revenue) | Published frontier AI safety framework, catastrophic-risk assessment summaries sent to Cal OES, explicit frontier-lab whistleblower protections, AG enforcement |
| **New York RAISE Act** | Signed Dec 19, 2025, amended Mar 2026 | Large frontier developers (`>10^26` ops and `$100M+` training cost) | Public safety frameworks, pre-deployment disclosures, mandatory **72-hour critical safety incident reporting**, civil penalties starting at `$1M`, AG enforcement |
| **Colorado AI Act (SB 26-189)** | Overhauled May 14, 2026, effective Jan 1, 2027 | Deployers and developers of **Automated Decision-Making Technology (ADMT)** | Consumer notices, algorithmic discrimination management, adverse-decision explanations, and appeal workflows across jobs, housing, credit, healthcare, insurance, education, and legal services |
| **Texas TRAIGA (H.B. 149)** | Effective Jan 1, 2026 | Businesses deploying covered high-risk AI in Texas | Transparency, anti-discrimination, and consumer protections with structured 60-day cure periods and AG penalties up to `$200K` per uncurable violation |

## 3. International Treaties and Global Scientific Bodies

- **Council of Europe Framework Convention on AI (CETS No. 225):** Opened September 2024 as the first legally binding international AI treaty focused on human rights, democracy, and the rule of law. The **European Union formally ratified CETS 225 in May 2026**, accelerating ratification processes across European states and international signatories including the UK and Canada.
- **UN Independent International Scientific Panel on AI:** Created by UN General Assembly Resolution `A/RES/79/325` on August 26, 2025 (emerging from the Global Digital Compact). The UN appointed its 40 multidisciplinary members for a three-year term in February 2026 and released its *Preliminary Report* in mid-2026 to provide member states with a shared scientific baseline on capabilities and systemic risks.

## 4. China: CAC Enforcement and TC260 Agent Standards

China operates one of the world's fastest technical-standard-to-enforcement pipelines through the **Cyberspace Administration of China (CAC)** and **National Technical Committee 260 on Cybersecurity (TC260)**:

- **AI Safety Governance Frameworks (v2.0 and v3.0):** Comprehensive risk-to-control matrices covering model, data, deployment, and supply-chain risks.
- **Ethics-Safety Guidelines 1.0 (May 2026):** Lifecycle risk classification explicitly addressing automation bias and human deskilling.
- **Security Guidelines for the Deployment and Use of AI Agents (mid-2026):** Targeted practice standards for high-permission autonomous LLM agents.
- **Soft-law / hard-gate mechanism:** Although TC260 standards are technically labeled voluntary practice guides, the CAC uses them as the pass/fail rubric for mandatory **algorithm filing** and public-deployment security reviews.

## Strategic Takeaway for Open Technical Standards

Federal legislation in the US is gridlocked, international treaties stay high-level on human rights, and frontier statutes (EU, CA, NY) regulate only the very largest labs. Meanwhile, **state and municipal procurement** (explicitly spared by EO 14365 and shielded by the market-participant doctrine) and **voluntary technical baselines** (NIST CAISI, LF AAIF, OWASP) are the fastest live levers for spreading verifiable agent security today.
