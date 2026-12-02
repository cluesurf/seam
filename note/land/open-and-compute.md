# Open Intelligence and Public Compute Landscape

Active open-model research ecosystems, licensing standards, and public or federated compute initiatives as of December 2026.

## 1. The Open-Source AI Definition Battle (OSAID 1.0)

As commercial labs increasingly released restrictive "open-weights" checkpoints under custom licenses while claiming open-source exemptions under laws like the EU AI Act, the **Open Source Initiative (OSI)** published **OSAID 1.0** to establish a bright line against open-washing.

Under OSAID 1.0, an AI system qualifies as open source only when it grants users the four freedoms (use, study, modify, share) alongside the preferred form for modification:
- Complete training and inference source code under OSI-approved licenses.
- Model parameters and weights under open terms.
- **Data Information** sufficient for a skilled practitioner to substantially reproduce the training corpus (provenance, collection methods, filtering pipelines, and public dataset links), even where underlying copyrighted texts cannot legally be redistributed verbatim.

## 2. Leading Open-Model Labs and Coalitions

| Initiative | Structure | Distinctive Contribution |
| --- | --- | --- |
| **Allen Institute for AI (AllenAI / OLMo)** | Nonprofit research institute | Publishes truly open end-to-end models (**OLMo** family) releasing weights, full training code, intermediate checkpoints, evaluation suites, and open data recipes (`Dolma`) for reproducible science |
| **EleutherAI** | Independent nonprofit research collective | Pioneer of open foundation research, interpretability, data-curation transparency, and standard evaluation harnesses (`lm-evaluation-harness`) |
| **The AI Alliance** | Multi-stakeholder industry + university coalition (IBM, Meta, universities, startups) | Coordinates open benchmarks, safety tooling, data-sharing programs, and integrations with US public compute pilots |
| **Hugging Face** | Commercial open-model hub | De facto distribution layer for open weights, datasets, spaces, and leaderboards, with mild centralization risk if distribution lacks mirrored content-addressed registries |
| **Mozilla Foundation & Mozilla.ai** | Public-interest nonprofit + subsidiary | Funds trustworthy open-source AI tooling, local/private model infrastructure, and digital-rights policy advocacy |
| **Open-Weight Commercial Labs (DeepSeek, Qwen, Meta Llama, Mistral)** | Private / corporate labs | Drive rapid frontier-class capability into open weights, lowering cost of intelligence globally while frequently omitting training data recipes or attaching custom commercial/usage licenses |

## 3. Public and Sovereign Compute Infrastructure

Both the United States and Europe have moved from pilot announcements to institutionalizing shared public compute outside commercial hyperscalers:

- **US National Artificial Intelligence Research Resource (NAIRR):** Launched as an NSF-led pilot with federal agencies and industry compute donations to give university and public-interest researchers access to GPU clusters, datasets, and software. Through 2025–2026, the NSF initiated the transition from temporary pilot status to a permanent **NAIRR Operations Center (NAIRR-OC)** to institutionalize peer-reviewed public access.
- **EuroHPC AI Factories:** Built on top of Europe's **EuroHPC Joint Undertaking** exascale supercomputers, AI Factories bundle dedicated AI-optimized supercomputing partitions, curated European datasets, and standardized open software stacks for startups, researchers, and SMEs across EU member states.
- **Hardware and Interconnect Ecosystem:** Open hardware groups (**Open Compute Project**, **RISC-V International**) continue pushing open data-center rack designs and open instruction-set accelerators to chip away at proprietary CUDA and hyperscaler lock-in over a multi-year horizon.

## 4. Real Bottlenecks Remaining in Open Compute

1. **Predatory credit economics:** Commercial clouds give startups six-figure free credit bundles and subsidize consumer tokens below marginal cost, making standalone community compute cooperatives hard to sustain unless anchored on sovereignty-mandated demand (universities, municipalities, clinics, regulated SMEs).
2. **Grid and transformer lead times:** Multi-year transmission queues and local water/noise moratoriums block mid-scale regional centers unless sited in brownfield industrial/municipal zones with closed-loop dry cooling.
3. **Export-control compliance overhead:** Extraterritorial rules (such as US BIS controls) chill cross-border academic GPU pooling, pushing resilient federations toward jurisdiction-isolated sovereign islands sharing open protocols rather than pooled regulated hardware.
