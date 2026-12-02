# 07 Decentralized Physical Production

Access to open intelligence and cooperative compute still leaves individuals vulnerable if food, shelter, machinery, spare parts, and repair infrastructure remain under centralized control. Intelligence designs, plans, and coordinates production; physical tooling and energy make material goods real.

This chapter defines a multi-scale industrial architecture built on seven design principles: **modularity, repairability, interoperability, distributed ownership, local resilience, regional specialization, and independently enforced safety**. Directly applying **Gap 6** from [gaps-and-fixes.md](gaps-and-fixes.md), it refuses local-autarky fantasies: neighborhoods do not build 2 nm semiconductor fabs or steel blast furnaces. Instead, communities own repair, machining, electronics assembly, agricultural machinery, food hubs, and panelized construction while trading openly across regional and global networks for high-capital upstream inputs.

---

## Five Geographic Production Scales

Every manufacturing process has a physical minimum efficient scale dictated by capital intensity, metallurgical tolerances, environmental controls, and specialized labor:

| Scale | Population served | Realistic productive capabilities |
| --- | --- | --- |
| **1. Household** | 1-10 | Personal compute, hand and power tools, basic repair, gardening, desktop fabrication |
| **2. Neighborhood** | 100-5,000 | Shared workshops, electronics diagnostics, equipment rental, cold storage, battery hubs |
| **3. Community** | 5,000-50,000 | CNC machining, sheet metal, PCB repair/assembly, agricultural co-ops, panelized housing |
| **4. Regional** | 50,000-1M+ | SMT assembly lines, industrial robotics integration, food hubs, material recovery, regional logistics |
| **5. National and global** | Millions | EUV semiconductor fabs, bulk metallurgy, specialty chemicals, mining, aerospace, precision bearings |

The goal is an interoperable network of resilient communities that satisfy essential maintenance and fabrication needs locally while participating in specialized trade without single-vendor dependency.

---

## Eight-Layer Physical Production Stack

```text
+-------------------------------------------------------------------------+
| Layer 8: Finished Products     Homes, tools, food, machines, computers  |
| Layer 7: System Assembly       Mechanical, electrical, software build   |
| Layer 6: Fabrication           CNC machining, printing, cutting, forming|
| Layer 5: Components            Motors, bearings, PCBs, seals, sensors   |
| Layer 4: Industrial Equipment  Machine tools, robots, ovens, presses    |
| Layer 3: Processed Materials   Alloys, polymers, lumber, glass, concrete|
| Layer 2: Raw Resources         Minerals, biomass, water, scrap recovery |
| Layer 1: Base Infrastructure   Power grid, zoned land, fiber, freight   |
+-------------------------------------------------------------------------+
```

Even an advanced local machine shop running CNC mills depends on upstream Layer 4-5 inputs (carbide cutters, precision spindle bearings, servo drives, microcontroller ICs). Independence rises systematically as a community maps upstream bottlenecks and maintains diversified suppliers, repair documentation, and strategic spare-parts reserves.

---

## Ten Industrial Resilience Metrics

Communities should publish an annual quantitative resilience audit rather than claiming vague self-sufficiency:

| Metric | Operational measurement |
| --- | --- |
| **1. Local production coverage** | Share of essential fabrication and repair demand met within the region |
| **2. Supplier diversity** | Count of independently controlled qualified suppliers per critical input |
| **3. Repair independence** | Share of industrial equipment maintainable without OEM cloud or dealer locks |
| **4. Inventory resilience** | Days of critical spare parts and raw stock available locally |
| **5. Energy resilience** | Hours of safe critical-process continuity during utility outages |
| **6. Design independence** | Share of deployed machines backed by complete editable documentation |
| **7. Ownership distribution** | Beneficial ownership concentration across regional facilities |
| **8. Recovery time** | Measured hours or days to restore production after a key machine fails |
| **9. Material circularity** | Share of metals, electronics, and construction goods recovered and reused |
| **10. External dependency count** | Number of P0 inputs lacking any qualified alternative supplier or substitute |

---

## Industrial Knowledge Graph and Dependency Atlas

Decentralizing production starts by mapping real industrial bills of materials (BOMs) before buying equipment. Public datasets (Census County Business Patterns, NAICS, UN Comtrade, BEA input-output tables, USGS Mineral Commodity Summaries, USDA NASS, EIA, EPA TRI, USPTO/WIPO) establish macroeconomic baselines, while component-level BOMs are built incrementally through open hardware projects and voluntary manufacturer participation.

### Core BOM and Production Schemas

PostgreSQL recursive CTEs traverse multi-tier supply graphs cleanly without requiring specialized graph databases at launch:

```ts
export interface IndustrialProduct {
  id: string
  name: string
  naicsCodes: string[]
  hsCodes: string[]
  components: Array<{ partId: string; quantity: number; critical: boolean }>
  materials: Array<{ materialId: string; massKg: number; gradeSpec: string }>
  processes: Array<{ processType: string; toleranceMm: number; machineClass: string }>
  standards: string[]
  verificationStatus: "draft" | "manufacturer_verified" | "independently_reproduced"
}

export interface IndustrialDependency {
  sourceId: string
  destinationId: string
  type: "material" | "component" | "equipment" | "energy" | "knowledge" | "logistics" | "maintenance"
  substitutabilityScore: number
  independentSupplierCount: number | null
  leadTimeDays: number | null
  geographicHhi: number | null
  verificationStatus: string
}

export interface ProductionJob {
  id: string
  orderId: string
  part: {
    designId: string
    revision: string
    contentHash: string
    approvedMaterialId: string
    quantity: number
  }
  processPlanId: string
  qualifiedEquipmentIds: string[]
  inspectionPlanId: string
  authorization: { approvedBy: string[]; policyVersion: string; expiresAt: string }
  status: "proposed" | "validated" | "authorized" | "executing" | "inspection" | "accepted" | "quarantined"
}
```

### Strategic Input Prioritization (P0–P3)

| Priority | Product families | Preferred mitigation mix |
| --- | --- | --- |
| **P0** | Water pumps, electrical protection gear, power converters, bearings, motors, seals, fasteners, farm spare parts | Strategic reserves, multi-supplier qualification, local machining and repair |
| **P1** | Machine tools, PLC/CNC controllers, industrial sensors, structural framing, HVAC/refrigeration | Regional modular assembly, standardized open controllers |
| **P2** | Battery packs, robotic workcells, PCB/SMT assembly equipment | Regional cooperatives, shared contract lines |
| **P3** | Advanced alloys, precision optics, leading-edge semiconductors, specialty chemicals | National/international diversification, recycling, design substitution |

Local manufacturing is not automatically cheaper or more resilient than stockpiling or qualifying three competing regional suppliers. Each bottleneck is scored by supplier count, lead time, inventory buffer, substitute availability, and shortage impact to pick the right response.

---

## Open Hardware Maturity and Modular Subsystems

Uploading an unverified CAD file does not create a reproducible machine. A complete open hardware release package includes sixteen artifacts: parametric CAD, dimensioned engineering drawings with tolerances, full BOM, approved substitute parts, electrical schematics, inspectable firmware source, assembly steps, required tooling list, functional verification tests, hazard/safety analysis, maintenance manual, calibration steps, measured test data, explicit license (CERN-OHL-P/W/S for hardware, Apache-2.0/GPL for software, CC BY for docs), revision history, and lifecycle retirement notes.

### Hardware Maturity Classification (H0–H7)

| Level | Verified status |
| --- | --- |
| **H0** | Conceptual sketch or unbuilt CAD |
| **H1** | Complete parametric CAD, BOM, schematics, and tolerances |
| **H2** | Working prototype built by original authors |
| **H3** | Independently reproduced prototype built by a third party from docs alone |
| **H4** | Documented endurance, reliability, and metrology test results |
| **H5** | Independent functional safety assessment and regulatory qualification |
| **H6** | Repeatable commercial manufacturing across multiple lots |
| **H7** | Established multi-vendor spare-parts and maintenance ecosystem |

### Standardized Modular Subsystems and Protocols

Standardizing ten reusable machine subsystems (structural frames, linear rails, rotary motor/gearbox mounts, electrical power cabinets, controllers, sensor harnesses, end effectors, workholding fixtures, independent safety interlocks, and planning software) dramatically shrinks spare-parts catalogs.

Industrial communication layers build on proven standards: **OPC UA** (structured machine data), **MTConnect** (machine-tool telemetry), **EtherCAT** (deterministic real-time motion), **Modbus** (legacy field devices), **ROS 2** (robotics integration), **STEP** (CAD exchange), **QIF** (quality metrology), **ISA-95** (plant integration), and **ISA/IEC 62443** (OT cybersecurity).

---

## Primary Production Capabilities and Unit Economics

### Precision CNC Machining

CNC mills, lathes, and metrology equipment form the backbone of local industrial independence because they turn standard bar and plate stock into fixtures, brackets, shafts, and replacement parts. An initial commercial machine shop (3-axis vertical machining center $85K, CNC lathe $65K, manual tools/saw $27K, tooling/workholding $30K, metrology $20K, CAD/CAM/utilities/rigging/initial stock $82K) requires roughly **$309K** in equipment capital (excluding leased building and working capital).

**Utilization governs survival:** With 2 production machines (4,000 available hours/year), $125/hr realized revenue, $25/hr variable cost, and $230K annual fixed overhead, **break-even utilization is 57.5%**. At 65% utilization (2,600 billable hours), revenue reaches $325K with a $30K operating surplus. Outsource specialty heat treating, grinding, and 5-axis work until demand justifies in-house capacity.

### Additive Manufacturing vs Injection Molding

3D printing removes upfront tooling costs for prototypes, custom fixtures, and urgent spare parts, yet loses on unit cost at volume. Comparing **$18/unit printed** against **$2/unit injection molded + $15,000 tooling** yields an exact crossover at **938 units**. A community polymer printing lab (10-20 enclosed printers, engineered ventilation, fire suppression, dry storage, post-processing) costs roughly **$65K**. Metal powder-bed fusion ($200K-$1M+ plus powder-handling fire safety) belongs at regional centers.

### Electronics Manufacturing Hierarchy

```text
Upstream Global ($10B-$30B+)   -> Semiconductor wafer fabrication & EUV
Regional / Global ($100M-$3B)  -> Advanced packaging & bare PCB fabrication
Regional Co-op ($230K+)        -> SMT PCB assembly (stencil, pick-and-place, reflow, AOI)
Community Lab ($43K)           -> Controller diagnostics, rework, harnessing, repair
```

Community centers start at the bottom two tiers ($43K repair/prototyping lab: oscilloscopes, rework stations, microscopes, ESD/fume controls, programmers, stock) and scale to a regional **$230K SMT assembly line** once order volume justifies it, publishing open KiCad controller modules to eliminate single-vendor PLC lock-in.

### Industrial Robotics and Safe Autonomous Factories (A0–A6)

Immediate commercial value comes from proven stationary industrial automation (CNC machine tending, palletizing, machine-vision inspection, repeatable welding) rather than speculative general-purpose humanoids. Buying a **$35K robot arm** is only a fraction of an installed workcell: end effector ($10K), fixtures ($15K), vision/sensors ($10K), safety guarding and interlocks ($20K), electrical/mechanical integration ($15K), programming/commissioning ($20K), and training/spares ($10K) bring total installed cost to **$135K**. Replacing 75% of a $90K repetitive labor task plus $20K throughput minus $15K incremental operating cost yields **$72,500/year net benefit (1.9-year simple payback)**.

### Hard Separation of AI Planning from Functional Safety

An autonomous factory must never let an AI model drive actuators directly or override safety limits:

```text
Customer Orders -> AI Design & Scheduling -> Independent Engineering Validation
  -> Manufacturing Execution System (Versioned Job Release)
  -> Deterministic Machine Controllers (PLC / CNC / Robot Motion)
  -> Physical Equipment & Metrology Inspection
  ===================================================================
  INDEPENDENT FUNCTIONAL SAFETY LAYER (Hardwired E-Stops, Light Curtains,
  Safety PLCs per ISO 12100 / ISO 13849 / IEC 62061 / ISO 10218)
```

| Autonomy level | Operational state | Mandatory human and safety role |
| --- | --- | --- |
| **A0-A1** | Manual or standalone automated machines | Direct operator setup and verification |
| **A2-A3** | Automated workcells and supervised plants | Engineering sign-off on revisions and toolpaths |
| **A4-A5** | Limited lights-out runs and adaptive planning | Independent validation gate, SPC metrology, hardwired safety |
| **A6** | High autonomy within qualified envelopes | Ongoing maintenance, recall liability, regulatory oversight |

Inspection alone cannot guarantee quality: producing 100,000 units at a 1% underlying defect rate with a 98% inspection catch rate still ships **20 defective units (200 DPMO)**. Process capability and calibrated metrology must control quality upstream.

### Agriculture, Food Hubs, Construction, and Circular Materials

- **Agriculture and food hubs:** A cooperative serving 10-50 farms pools tractors, implements, irrigation telemetry, crop monitoring, and pilot weeding machinery for roughly **$320K**, paired with verified surface or groundwater rights before buying land. A small regional food hub (washing, grading, cold storage, licensed processing, packaging, delivery vans, FSMA hazard controls) costs roughly **$700K**.
- **Panelized housing construction:** Standardized wall, floor, and roof panel shops (~$650K equipment capital) cut framing time reliably without waiting for experimental concrete printers. However, construction economics expose a vital constraint: on a 1,200 sq ft home ($264K building + $100K land + $60K site utilities + $45K soft costs = **$469K total**), a **20% construction cost reduction** lowers total home cost to **$416,200 (11.3% total savings)**. Construction automation must pair with the land-trust and zoning reforms in [06-economic-ownership.md](06-economic-ownership.md).
- **Circular materials:** Communities establish repair/salvage centers ($50K-$250K) and sorting facilities ($250K-$2M) first, partnering with qualified regional smelters and recyclers. Circularity trims upstream raw-material exposure without eliminating virgin inputs for steel, copper, lithium, rare earths, and high-purity silicon.

---

## Right-to-Maintain Procurement and Phased Deployment

Every cooperative machine purchase must pass a ten-point **Right-to-Maintain Procurement Gate**: complete service schematics, open-market spare parts, local fault diagnostics without vendor cloud approval, offline continuity with zero mandatory SaaS fees, exportable operational data, permitted third-party repair, documented vendor-insolvency escrow, commodity bearings/motors/controllers, clear security patch policy, and calibrated safety documentation. Spare parts follow a seven-tier inventory rule ranging from local replenishment consumables to regionally pooled expensive modules.

### Permitting Discipline Before Site Control

Never buy industrial land before verifying zoning, building occupancy class, three-phase electrical service, fire-authority clearances, local air-district rules, hazardous-material reporting (CUPA/HMBP), wastewater/stormwater limits, and Phase I environmental status. Existing suitable industrial leases clear permitting in **1-4 months**, whereas greenfield industrial development runs **9-48+ months**.

### Four Facility Tiers and Demand-First Rollout

| Tier | Facility footprint | Illustrative capex | Primary function |
| --- | --- | --- | --- |
| **Tier 1: Neighborhood center** | 2,000-5,000 sq ft | $150K-$400K ($250K model) | Electronics repair, polymer printing, light metal/wood, shared tools |
| **Tier 2: Community plant** | 8,000-20,000 sq ft | $1M-$3M ($1.8M model) | CNC shop, electronics, additive, metal fab, first robotic cell, working capital |
| **Tier 3: Regional campus** | 50,000-200,000 sq ft | $15M-$75M ($40M model) | Federated specialized plants, SMT line, food hub, panel shop, recovery |
| **Tier 4: National network** | 1,000 T1 + 250 T2 + 25 T3 + 10 strategic | ~$6.7B illustrative | Distributed industrial baseline (still supplemented by global trade) |

For an illustrative **Tier 2 community plant** ($1.8M capitalization, $1.58M fixed annual costs, 10% variable cost), break-even revenue is **$1.76M/year**; at $2.10M commercial revenue, modeled annual surplus reaches **$310K** (17.2% return on capital before taxes and statutory reserves).

### Demand-First Sequencing (No Early Equipment Purchases)

1. **Phase 0 (Days 1-30, $1K-$10K):** Zero equipment purchases. Catalog 30 regional shops, interview 10 commercial buyers, contact NIST Manufacturing Extension Partnership (MEP) advisers, and map unmet local fabrication bottlenecks.
2. **Phase 1 (Months 2-4, $25K-$100K):** Commission engineering, machine-safety, and financial feasibility studies; launch the open Industrial Dependency Atlas software prototype.
3. **Phase 2 (Months 3-9, $50K-$250K):** Operate a **contract manufacturing coordination network** routing real paid orders to existing underutilized local shops using standardized RFQs and inspection records.
4. **Phase 3 (Months 6-18, $250K-$1.8M):** Lease an already-zoned industrial space and acquire only the equipment backed by proven Phase 2 order flow.
5. **Phase 4-6 (Years 1-10+):** Add validated robotic workcells, federate regional food/construction/logistics operators, and bid on standard public procurement contracts (SAM.gov, APEX Accelerators).

---

## Epistemic Status and Open Limits

- **Commercially proven today:** CNC job shops, SMT PCB lines, stationary robotic workcells, panelized housing factories, agricultural machinery co-ops, regional food hubs, OPC UA/MTConnect/ROS 2 stacks, and ISO/OSHA functional safety engineering.
- **Conceptual planning estimates:** All facility budgets, payback calculations, Tier 1-4 network totals, and software schemas are planning templates requiring site-specific quotes, licensed engineering stamps, and real customer letters of intent.
- **Unresolved structural limits:**
  1. **Capital-intensive upstream chokepoints (Gap 6):** Leading-edge semiconductors, specialty chemicals, bulk primary metallurgy, and rare-earth refining remain regional or global natural-scale industries that local workshops cannot replicate.
  2. **Skilled trades bottleneck:** Experienced machinists, controls engineers, and functional safety specialists are scarce; automation software cannot safely replace them on day one.
  3. **Liability and certification overhead:** Open-source hardware licenses do not shield manufacturers from product liability, structural building codes, or medical/aerospace certification costs.

---

**Related chapters:** [gaps-and-fixes.md](gaps-and-fixes.md) · [solution-space.md](solution-space.md) · [05-distributed-compute.md](05-distributed-compute.md) · [06-economic-ownership.md](06-economic-ownership.md) · [08-agent-security.md](08-agent-security.md)
