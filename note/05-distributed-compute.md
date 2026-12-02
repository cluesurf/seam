# 05 Distributed Compute Infrastructure

Open model weights fail to deliver technological independence if the silicon, electricity, cooling, fiber, and data centers required to execute them remain concentrated under a handful of hyperscale operators. Even permissive licenses leave downstream communities exposed to hardware allocation rationing, sudden tariff hikes, or remote account suspension.

This chapter defines a multi-scale physical and protocol architecture for independently owned computing infrastructure. It directly implements **Gap 6** from [gaps-and-fixes.md](gaps-and-fixes.md) by drawing an honest physical boundary between tiers that communities and cooperatives can decentralize today (local inference, fine-tuning, regional colocation, federated scheduling) and upstream natural monopolies (extreme ultraviolet lithography, leading-edge wafer fabrication, multi-gigawatt transmission substations) that require open standards, public research capacity, and supply-chain governance.

---

## Four Dimensions of Material Independence

True operational sovereignty separates into four distinct layers that must be engineered independently:

| Dimension | Operational meaning | Common failure when ignored |
| --- | --- | --- |
| **Computational** | Execute useful models and code without mandatory external authorization | Local hardware bricked by cloud license servers |
| **Physical** | Enforceable title, lease, or cooperative ownership over servers and sites | Landlord or vendor reclaims capacity during shortages |
| **Energy** | Reliable electricity access, storage, and flexible load management | Utility queue delays or tariff spikes halt operations |
| **Institutional** | Transparent governance, replacement reserves, and contractual exit rights | Captured boards or underfunded depreciation collapse the operator |

---

## Five Physical Compute Scales

Workloads obey physics. Tightly synchronized frontier pretraining demands microsecond all-reduce interconnects across thousands of accelerators, while personal inference, scientific batch processing, evaluation, and domain fine-tuning distribute cleanly across independent sites.

| Scale | IT power capacity | Illustrative capital | Primary ownership model |
| --- | --- | --- | --- |
| **1. Personal workstation** | 0.2-2 kW | $2K-$30K | Individual ownership |
| **2. Household node** | 1-5 kW | $5K-$75K | Household or micro-team |
| **3. Community compute lab** | 10-100 kW | $100K-$3M | Local cooperative, library, or university lab |
| **4. Regional compute center** | 0.25-5 MW | $5M-$250M | Regional cooperative, municipal utility partner, or independent host |
| **5. National research facility** | 10-100+ MW | $150M-$5B+ | Public research consortium or national laboratory |

### Workload-to-Scale Suitability Matrix

| Workload | Personal (0.2-2 kW) | Community (10-100 kW) | Regional (0.25-5 MW) | National (10-100+ MW) |
| --- | --- | --- | --- | --- |
| Personal AI inference | Excellent | Excellent | Good | Unnecessary |
| Private knowledge retrieval | Excellent | Good | Conditional | Unnecessary |
| Software compilation and CI | Good | Excellent | Excellent | Conditional |
| Independent safety evaluation | Good | Excellent | Excellent | Excellent |
| Dataset curation and filtering | Good | Excellent | Excellent | Excellent |
| Fine-tuning and domain models | Limited | Good | Excellent | Excellent |
| Scientific simulation | Limited | Good | Excellent | Excellent |
| Frontier model pretraining | Poor | Limited | Conditional | Excellent |

A network of residential computers over consumer broadband cannot replace an InfiniBand-linked pretraining cluster. Communication latency, memory bandwidth, and WAN transfer speeds force a **heterogeneous architecture**: tightly connected clusters handle communication-bound training while distributed nodes own inference, private memory, evaluation, and batch science.

---

## Upstream Bottlenecks vs Decentralizable Tiers (Gap 6)

Pretending that local cooperatives can print 2 nm wafers or string multi-gigawatt transmission lines damages engineering credibility. The semiconductor supply chain spans eight highly specialized stages:

```text
1. Raw silicon, gases, specialty chemicals
2. Lithography, etch, deposition, metrology equipment (ASML, Applied, Lam, KLA)
3. Chip architecture and EDA toolchains (Synopsys, Cadence, OpenROAD)
4. Leading-edge wafer fabrication (TSMC, Samsung, Intel: $10B-$30B+ per fab)
5. High-bandwidth memory (SK hynix, Samsung, Micron)
6. Advanced packaging (CoWoS, chiplets, interposers)
7. Board, firmware, and server integration (OCP, OpenBMC, ODMs)
8. Procurement, hosting, operations, and repair
```

### Realistic Decentralization Boundary

| Layer | Decentralization potential | Practical strategy |
| --- | --- | --- |
| Server ownership, assembly, repair | Very high (today) | Cooperative procurement, right-to-repair contracts, modular racks |
| Operating systems, runtimes, schedulers | High (today) | Standard Linux, OCI containers, llama.cpp, vLLM, Slurm, Kubernetes |
| Firmware and board security | Moderate (1-3 years) | OpenBMC, OpenTitan, verifiable signed firmware chains |
| Instruction sets and accelerators | Moderate (3-7 years) | RISC-V International, CHIPS Alliance, OpenXLA, TVM portability |
| Mature-node logic and packaging | Capital-intensive ($100M-$10B) | Regional packaging expansion, shared multi-project wafer access |
| Leading-edge EUV logic and HBM | Natural monopoly ($10B-$30B+) | Supply-chain concentration tracking (HHI), open interconnect mandates, public research capacity reservations |

Public semiconductor industrial policy (such as multi-billion-dollar fabrication subsidies) should tie capital support to measurable public-interest conditions: documented hardware interoperability, non-exclusive research allocations, repair documentation, and concentration monitoring rather than subsidizing private vendor lock-in.

---

## Facility Development Sequence and Siting Physics

Land is never the first asset to buy. Cheap rural acreage frequently requires millions of dollars in substation upgrades and dark-fiber builds before it can power a single rack.

### Four Physical Deployment Models

1. **Lease colocation capacity (recommended first step):** Own the servers and control credentials while renting power, cooling, fire suppression, and redundant fiber inside an established facility. Proves real demand and unit economics without construction risk.
2. **Retrofit existing industrial space:** Lower capex than ground-up builds, bounded by existing transformer capacity and floor loading.
3. **Deploy prefabricated modular pods:** Enables incremental 100-500 kW scaling once utility interconnection and zoning exist.
4. **Construct a dedicated regional facility:** Justified only after utilization and member demand outgrow colocation.

### Site Feasibility Scoring Weights

| Factor | Weight | Fatal-defect screen |
| --- | --- | --- |
| Electrical service capacity and queue | 30% | No credible energization timeline within budget |
| Physically diverse fiber routes | 15% | Single-conduit monopoly with prohibitive buildout |
| Zoning and environmental permitting | 15% | Incompatible land use or unresolved environmental conflict |
| Water availability and drought rules | 10% | Evaporative design in a restricted basin |
| Natural hazards and insurability | 10% | Uninsurable wildfire, flood, or seismic exposure |
| Total parcel and tariff economics | 10% | Uncompetitive industrial electricity tariff |
| Community acceptance and workforce | 10% | Unresolved local opposition or absent technical labor |

A high weighted score never overrides a fatal defect in electrical capacity, permitting, or insurability. Acquire sites via contingent purchase options only after written utility feasibility and preliminary planning consultations.

### Illustrative 1 MW Regional Facility Capital Plan

| Capital component | Planning range | Notes |
| --- | --- | --- |
| Property acquisition | $0.5M-$3.0M | Serviced industrial parcel |
| Building shell and site work | $1.5M-$5.0M | Structural, seismic, security |
| Utility interconnect and switchgear | $1.5M-$5.0M | Long-lead transformers often dictate schedule |
| UPS and backup power | $1.0M-$3.0M | Short-term ride-through and safe shutdown |
| Cooling and mechanical systems | $1.0M-$3.0M | Matched to target rack density (kW/rack) |
| Fiber entry and physical security | $0.5M-$2.0M | Dual-entry conduits, access controls |
| Engineering, permits, contingency | $1.5M-$7.0M | Licensed electrical, mechanical, fire, civil |
| **Facility subtotal** | **$7.5M-$28.0M** | 25-40 year structural asset horizon |
| Computing hardware | $5.0M-$30.0M+ | 3-6 year depreciation horizon |
| **Total initial capital** | **$12.5M-$58.0M+** | Conceptual planning range, never a vendor quote |

---

## Energy and Facility Engineering Realities

### Utility Interconnection and Ratepayer Protection

Data centers already represent a rapidly growing share of national electricity demand. For an illustrative 1 MW average IT load at `PUE = 1.25` (80% average utilization on a 1.25 MW rated IT base), annual facility electricity reaches **8.76 GWh**. At $0.14/kWh plus a $15/kW monthly demand charge, the annual utility bill totals roughly **$1.45 million**.

Cooperative facilities must uphold **cost-causation principles**: customer-funded utility upgrades, security deposits for abandoned builds, and transparent load forecasts so computing cooperatives never shift grid expansion expenses onto residential households. Where workloads are interruptible (batch training, scientific sweeps, dataset indexing), cooperatives can participate in demand-response tariffs, curtailing non-interactive loads during grid stress events.

### Why Annual Renewable Matching Does Not Equal Off-Grid Power

Consider a facility drawing 1.25 MW continuously (10.95 GWh/year, 30 MWh/day). At a 22% solar capacity factor and 15% system losses, matching annual energy requires roughly **6.68 MW of installed solar** (~47 acres at 7 acres/MW). Adding 12 hours of battery autonomy at 85% usable depth of discharge requires **17.65 MWh of storage** and still fails during multi-day winter storms.

The practical energy architecture combines grid interconnection, diversified power purchase agreements, on-site solar plus short-duration storage, and flexible workload scheduling rather than pursuing isolated off-grid microgrids for ideological purity.

### Thermal and Water Accounting

Every watt consumed by silicon becomes heat: 1 MW of IT load rejects 1 MW of thermal energy continuously. Facilities must measure and publish annual operational metrics rather than vendor design claims:

```text
PUE = Total Facility Electricity / IT Equipment Electricity
WUE = On-Site Direct Water Consumption (liters) / IT Equipment Electricity (kWh)
```

At 1,000 kW continuous IT load and `WUE = 0.50 L/kWh`, direct water use equals **3,170 gallons/day (1.16M gallons/year)**, excluding upstream generation water. Water-constrained regions should favor closed-loop dry cooling or direct-to-chip liquid cooling with dry heat rejection, paired with strict drought operating plans. Waste-heat reuse (greenhouses, district heating) is valuable only when colocated seasonal demand makes independent economic sense.

### Networking and Bulk Transfer Physics

Separate internal cluster fabrics (InfiniBand or high-speed RoCE Ethernet) from regional WAN connectivity (dedicated internet access, dark fiber, internet exchange peering). Purchasing transit from two telecom carriers gives zero redundancy if both lease wavelengths inside the same roadside conduit. Verify physical route diversity during procurement.

WAN bandwidth imposes hard bounds on dataset movement: transferring **100 TB over a 10 Gbps link at 80% effective throughput requires 1.16 days** of uninterrupted transfer. Federated architectures therefore colocate batch workloads near cached datasets whenever possible.

---

## Federated Compute Workload and Settlement Protocol

Without shared protocols, independent cooperatives degenerate into fragmented miniature clouds. The federation layers over proven open infrastructure (Kubernetes, Slurm, HTCondor, OCI containers, SPIFFE/SPIRE identity, WireGuard, OpenTelemetry, S3-compatible object storage).

### Seven-Layer Federation Stack

```text
+-------------------------------------------------------------------+
| 7. Application Interface   Inference, batch, eval, simulation API |
| 6. Workload Spec           OCI digest, hardware bounds, policy    |
| 5. Resource Discovery      Signed provider manifests and health   |
| 4. Identity & Auth         SPIFFE workload IDs, Keel permits      |
| 3. Execution Adapters      Slurm / Kubernetes / local runtime     |
| 2. Metering & Settlement   Cryptographic usage logs, billing      |
| 1. Sovereign Operator      Independent hardware, keys, exit right |
+-------------------------------------------------------------------+
```

### Provider Manifest and Portable Job Schemas

```ts
export interface ComputeProvider {
  id: string
  operator: string
  jurisdiction: string
  resources: {
    vcpuCount: number
    memoryBytes: number
    accelerators: Array<{ model: string; vramBytes: number; count: number; interconnect: string }>
    storageBytes: number
  }
  policies: {
    acceptedWorkloads: Array<"inference" | "batch" | "training" | "eval">
    dataResidency: string[]
    isolationClasses: Array<"microvm" | "container" | "bare_metal">
  }
  pricing: { currency: string; acceleratorHourMicros: number; preemptibleDiscountPct: number }
  evidence: Array<{ type: "pue" | "wue" | "soc2" | "benchmark"; digest: string; verifier: string }>
  signingKey: string
}

export interface ComputeJob {
  id: string
  artifactDigest: string
  requirements: {
    vcpuCount: number
    memoryBytes: number
    acceleratorModel?: string
    acceleratorCount?: number
    maxRuntimeSeconds: number
  }
  inputs: Array<{ uri: string; sha256: string }>
  outputs: Array<{ targetUri: string; encryptToKey: string }>
  constraints: {
    jurisdictions: string[]
    maxCostMicros: number
    networkPolicy: "none" | "allowlist"
    isolationClass: "microvm" | "container" | "bare_metal"
    preemptible: boolean
  }
  authorizationGrantId: string
}
```

### Scheduling and Anti-Manipulation Pipeline

```text
Job Submit -> Identity Verify -> Safety/Policy Gate -> Budget Reserve
  -> Provider Match -> Fair-Share Queue -> Isolated Execution
  -> Usage Metering -> Output Verify -> Atomic Settlement Reconciliation
```

- **Capacity balancing:** Regional cooperatives allocate capacity transparently across pools (for example, 35% commercial revenue, 30% research allocations, 25% community/educational access, 10% maintenance reserve), lending idle reserved slots to preemptible batch jobs.
- **Anti-political-manipulation rule:** Scheduling code enforces objective quotas and published priority classes. Any exceptional suspension or refusal requires a logged justification and independent appeal, preventing operators from quietly throttling political or institutional critics.
- **Segregated security administration:** Separate physical access, network engineering, workload scheduling, financial accounting, and security auditing across distinct roles aligned with NIST SP 800-53, ISO/IEC 27001, and TIA-942. No single administrator may simultaneously alter billing ledgers, read tenant workloads, and approve hardware procurement.

---

## Cooperative Ownership and Unit Economics

Rural electric and telecommunications cooperatives demonstrate that member-owned entities can finance and run capital-intensive distributed utilities over decades. A computing cooperative adapts this model across multi-class membership (individual users, workers, research institutions, local businesses, community organizations, and non-controlling capital providers) while retaining strict securities-law compliance.

### Matching Financing Duration to Asset Lifespan

Paying for rapidly depreciating GPUs with 15-year debt guarantees insolvency. Financing horizons must match physical depreciation:

| Asset class | Economic lifespan | Appropriate financing instrument |
| --- | --- | --- |
| AI accelerators | 3-6 years | Short-term equipment lease, member equity, cash reserves |
| Servers and storage | 3-7 years | Equipment financing or retained earnings |
| Network switches and optics | 5-10 years | Medium-term commercial credit |
| Battery energy storage | 8-15 years | Project finance or green infrastructure credit |
| Electrical and mechanical plant | 15-40 years | Long-term commercial debt, municipal bonds, loan guarantees |
| Building shell and land | 25-50+ years | Long-term mortgage or community infrastructure trust |

### Accelerator-Hour Unit Economics

Hourly compute cost obeys:

```text
C_hour = (C_capital + C_energy + C_operations + C_maintenance + C_reserves) / H_billable
```

Utilization dominates unit economics because idle silicon depreciates at full speed. For an illustrative **64-accelerator cluster** ($3.0M hardware amortized over 4 years = $750K/year, $450K operations/colocation, $150K electricity -> **$1.35M/year total cost**):
- At **70% billable utilization** (392,448 billable hours/year), break-even rate is **$3.44/accelerator-hour**.
- At **35% utilization**, break-even doubles to **$6.88/accelerator-hour**, rendering the cooperative uncompetitive.
- At **85% utilization**, break-even drops to **$2.83/accelerator-hour**.

Cooperatives must therefore maintain mandatory hardware-replacement reserves, validate real anchor demand before purchasing racks, and avoid selling unlimited flat-rate accelerator tiers without strict rate quotas.

### Personal Reference Nodes and Staged Rollout

Individuals can start today without waiting for legislation or data-center construction:

| Stage | Horizon | Illustrative budget | Verification gate to advance |
| --- | --- | --- | --- |
| **Stage 1: Personal node** | 0-3 months | $1K-$15K | Local inference, metered workloads, backup restore, electrical safety check |
| **Stage 2: Colocation pilot** | 3-12 months | $100K-$750K | Paying users, >60% sustained utilization, verified provider failover |
| **Stage 3: Regional feasibility** | 6-18 months | $150K-$750K | Written utility study, contingent site option, audited pro forma (kill switch if unviable) |
| **Stage 4: Dedicated facility** | 18-48+ months | $12.5M-$58M+ | Binding capital commitments, 1.25x+ debt-service coverage, full permits |

Stage 3 carries an explicit **no-go gate**: spending $350K to prove a rural site lacks economical power or fiber is a success when it prevents a $25M stranded facility.

---

## Epistemic Status and Open Limits

- **Ready for deployment today:** Personal inference workstations, colocation-hosted cooperative clusters, OCI/Slurm/Kubernetes federation adapters, SPIFFE identity, and transparent PUE/WUE metering.
- **Conceptual models requiring site-specific engineering:** All facility budgets, debt-service models, utility bills, and cooperative capitalization mixes are planning templates. Actual deployments require licensed electrical, mechanical, fire, and civil engineers plus securities and cooperative legal counsel.
- **Unresolved structural limits:**
  1. **Upstream silicon concentration (Gap 6):** Distributed ownership of servers does not break dependence on three leading-edge logic foundries, one EUV lithography supplier, and three HBM manufacturers. Progress there is decade-scale industrial policy.
  2. **Grid interconnection bottlenecks:** Multi-year transformer and transmission queues in high-demand regions can delay dedicated facilities regardless of available capital.
  3. **Hardware depreciation velocity:** Rapid generational efficiency jumps in accelerators can strand cooperative hardware before 4-year payback unless leases, secondary resale markets, and modular upgrade paths are built into financial covenants.

---

**Related chapters:** [gaps-and-fixes.md](gaps-and-fixes.md) · [solution-space.md](solution-space.md) · [04-open-intelligence.md](04-open-intelligence.md) · [06-economic-ownership.md](06-economic-ownership.md) · [07-physical-production.md](07-physical-production.md)
