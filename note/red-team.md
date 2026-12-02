# Adversarial Red-Team Audit

A ruthless, full-stack stress test of every layer in Seam: runtime code, cryptography, MCP proxying, Lean 4 formal proofs, human operators, developer workflows, institutional governance, law, economics, physical supply chains, and frontier AI.

Every finding below separates three outcomes honestly:
1. **Patched in v0.1** (concrete software and protocol fixes applied directly in [`../code/`](../code/) and [`../rule/protocol.md`](../rule/protocol.md)).
2. **Chiseled in architecture** (structural design upgrades refined across [`note/`](readme.md)).
3. **Permanent hard constraint** (limits that software, cryptography, or statutes cannot eliminate and must never over-promise).

---

## Layer 1: Code and Formal Proof Divergences

Auditing the initial v0.1 TypeScript gateway and Lean 4 kernel uncovered sixteen concrete implementation flaws and seven spec-to-code divergences.

### 1.1 Critical Runtime and Protocol Exploits (Patched in v0.1)

| ID | Attack vector | Concrete exploit mechanism | Structural fix applied |
| --- | --- | --- | --- |
| **C-01** | **MCP JSON-RPC batch bypass** | Sending a JSON-RPC 2.0 batch array (`[{method:"tools/call",...}]`) gave `Array.method === undefined`, forwarding every batched tool call straight past authorization, budgets, and receipts. | Reject all non-plain-object payloads and JSON-RPC batch arrays fail-closed in `code/mcp.ts`. |
| **C-02** | **Unchecked non-`tools/call` MCP methods** | `resources/read`, `prompts/get`, `resources/subscribe`, and server-initiated `sampling/createMessage` bypassed the gateway completely, while `tools/list` let compromised servers inject prompts via tool descriptions. | Enforce a strict MCP method allowlist, gate `resources/read` and `prompts/get`, block server-initiated `sampling/*` and `elicitation/*`, and support `tools/list` schema-digest pinning. |
| **C-03** | **MCP argument aliasing and host env leak** | Tool arguments named `filepath`, `uri`, or `dest` bypassed a fixed key list, raw args were forwarded instead of canonicalized paths, and the downstream MCP subprocess inherited host `process.env` and wrong `cwd`. | Require explicit per-tool path extraction, rewrite forwarded args to canonical `resolved_resource`, pin `cwd: workspaceRoot`, and pass a minimal `env` allowlist. |
| **C-04** | **Self-trusting CLI root key** | Defaulting `seam mcp` to trust `grant.issuer_public_key` embedded inside an untrusted `grant.json` let any attacker forge root grants. | Require explicit `--root-key` and persistent `--gateway-key` flags, never self-trusting embedded grant keys. |
| **C-05** | **Volatile restart replay** | Keeping revocations, used approval nonces, and budgets solely in RAM allowed a gateway restart to revive revoked grants, replay unexpired approvals, and reset budgets to 100%. | Add durable atomic state persistence (`stateFilePath`) reloaded on startup so revocations, nonces, and ledger balances survive restarts. |
| **C-06** | **Dangling symlink zero-race escape** | `fs.existsSync` returns `false` on a dangling symlink (`src/out -> /tmp/outside`), letting path validation treat it as a safe new file inside `src/` while `writeFileSync` followed the symlink outside the workspace. | Walk every path segment with `lstatSync` + `readlinkSync`, reject any symlink resolving outside `workspaceRoot` or targeting sensitive files, and open files with `O_NOFOLLOW`. |

### 1.2 High and Medium Code Exploits (Patched in v0.1)

- **Zero-cost `{}` bypass and dropped `actualCost` units (H-01):** Caller-supplied `estimated_cost: {}` bypassed budgets and thresholds, and omitting `bytes_written` or `compute_ms` from `estimated_cost` silently dropped post-execution accounting. *Fix:* Compute mandatory server-side minimum costs per verb/payload (including `bytes_written` before writing), reject empty/zero-cost reservations, and never refund completed side effects on post-execution overruns.
- **Prototype pollution in `ResourceMap` (H-02):** Plain `{}` objects let unit names like `__proto__`, `constructor`, or `toString` corrupt ledger arithmetic or return `false` on threshold checks. *Fix:* Use null-prototype maps (`Object.create(null)`), strict `Object.hasOwn`, and regex validation `/^[a-z][a-z0-9_]{0,63}$/` on every resource unit name.
- **Duplicate `grant_id` table overwrite (H-03):** Calling `grants.set()` before `ledger.initAccount()` overwrote an existing revoked or child grant before throwing. *Fix:* Reject duplicate `grant_id`, validate `schema_version`, `ttl_ms > 0`, and `parentDepth + 1 <= MAX_DELEGATION_DEPTH` before any state mutation.
- **Percent-encoded URL traversal (H-04):** WHATWG `URL.pathname` preserves `%2e%2e` and `%2f`, allowing downstream servers that decode them to escape an allowlisted URL prefix. *Fix:* Reject `%2e`, `%2f`, `%5c`, and embedded `username`/`password` userinfo in `canonicalizeUrl`.
- **MCP request-ID collision and `isError: true` refund gaming (H-05):** Duplicate or mixed-type IDs (`1` vs `"1"`) leaked reservations, and a side-effecting tool returning `isError: true` earned a 100% budget refund. *Fix:* Key in-flight calls by typed ID (`num:` / `str:`), reject duplicates, and commit `tool_calls` once forwarded to an external server.
- **Sensitive-file denylist gaps and `run_test` env inheritance (H-06):** Regex `/^\.env($|\.)/i` missed `.envrc`, `.env_prod`, `.env-local`, `.npmrc`, `.netrc`, `.git/config`, and `*.key`/`*.pem`, and `run_test` inherited host `process.env` (`NODE_OPTIONS`) without a byte cap. *Fix:* Expand sensitive-file guards, enforce `MAX_READ_BYTES`, and spawn test runners with `env: {}` and `cwd: workspaceRoot`.
- **Uncaught canonicalization throws and receipt-log TOFU (M-01 to M-04):** Cyclic objects or `NaN`/`Infinity` bypassed deny receipts; `verify-log` without `--public-key` trusted line 0 blindly and accepted empty or non-monotonic logs. *Fix:* Wrap `digestParams` with cycle-safe `WeakSet` + `try/catch`, require `--public-key` in `verify-log`, and check timestamp monotonicity and `receipt_id` uniqueness.

### 1.3 Lean 4 Kernel vs Runtime Divergences (Honest Boundary)

A machine-checked Lean 4 proof verifies the **policy state machine**, never the host OS or silicon beneath it:

| Formalized in `code/proof/` | Real-world runtime gap | Required engineering bridge |
| --- | --- | --- |
| Single `Nat` resource unit | Multi-unit JS integer maps (`usd_cents`, `tool_calls`, `bytes_written`) | Strict null-prototype integer validation + differential conformance fuzzing |
| Pre-canonicalized immutable `List String` scopes | Live mutable POSIX filesystem (TOCTOU symlink swaps, hard links) | `lstatSync` + `O_NOFOLLOW` in Node, and `openat2`/`RESOLVE_BENEATH` or microVM mount isolation in production |
| Pure in-memory uninterrupted state | Crashes, restarts, clock rollbacks, local log truncation | Durable WAL journal, monotonic high-water clock guard, and remote append-only witness checkpoints |
| Assumes every effect routes through `authorizeAction` | Unsandboxed downstream MCP servers and shell tools | OS microVM (`Firecracker`/`gVisor`), network namespaces, and upstream credential brokers |

**Hard constraint:** A user-space Node proxy running under the same OS user account as an agent with shell access or plaintext signing keys cannot defend against host compromise. Production deployments must separate signing keys (HSM/WebAuthn/root daemon) and isolate execution in OS sandboxes.

---

## Layer 2: Human and Operational Attack Surface

### 2.1 Composition ("Salami") Attacks and Threshold Smurfing
- **Exploit:** A per-action `approval_threshold` of `$25` inside a `$500` grant lets a hijacked agent execute twenty silent `$24.99` transfers with zero human prompts. Across scheduled cron/CI runs, per-grant ledgers reset completely. Similarly, an agent inside a silent workspace allowlist can read confidential files and exfiltrate them byte by byte across benign PR bodies or build slow logic backdoors across five small commits.
- **Architectural chisel:**
  1. Enforce **rolling-window cumulative approval thresholds** at the root-grant and principal level (implemented in `code/gateway.ts` alongside per-action thresholds).
  2. Enforce **irreversible session taint partitioning**: once a session reads a confidential resource scope, its grant permanently sheds external-egress and public-write verbs (split secret-reading and external-writing into separate sessions across a deterministic sanitizer).
  3. Gate cumulative repository diffs in CI with deterministic secret and policy scanners rather than evaluating single tool calls in isolation.
- **Hard constraint:** Subtle semantic backdoors composed across legitimate code edits cannot be eliminated by an authorization gateway alone.

### 2.2 Semantic Approval Gaps and Local Key Custody
- **Exploit:** Binding an `ApprovalToken` to `SHA-256(canonicalJson(params))` stops post-approval byte tampering, yet fails when an agent submits minified JS, base64 payloads, Unicode bidi homoglyphs, or an innocent `npm test` triggering a backdoored `postinstall` script written silently earlier. Tighten thresholds and users rubber-stamp thirty popups a day, while adding dual-key review often slips into Slack "LGTM my token" buddy-stamping. Worse, if root-issuer keys sit on the developer's laptop under the same UID as the agent, any shell escape steals the keys.
- **Architectural chisel:**
  1. Keep root and approver keys outside the agent's OS user boundary (hardware WebAuthn/YubiKey, HSM, or dedicated root-owned daemon).
  2. Render approvals via **deterministic semantic summarizers** (parsed unified diffs, exact dollar deltas, resolved target hosts) and **hard-deny opaque/minified/binary blobs** from single-click approval.
  3. Require M-of-N quorum plus external witness logging for root-issuer key rotation and run periodic synthetic canary prompts to measure real human rubber-stamp rates.
- **Hard constraint:** Colluding quorum insiders and hurried humans misled by genuinely plausible code remain permanent human vulnerabilities.

### 2.3 Developer Friction and Shadow Bypassing
- **Exploit:** When a strict proxy breaks an urgent deploy, engineers edit `mcp.json` to call the downstream server directly or disable the wrapper in CI. Granting a single `run_shell` tool nullifies every file and URL check because the child shell reads `.env` and curls arbitrary hosts directly. Brittle fail-closed tool maps rot until teams replace them with wildcard `/` grants and multi-week TTLs.
- **Architectural chisel:**
  1. **Make bypassing impossible rather than merely against policy:** remove raw cloud/git/API credentials from developer laptops and CI runners so only the upstream credential broker and egress gateway hold live tokens (bypassing Seam returns HTTP 401).
  2. Ship a **learn/record-and-tighten workflow** that drafts minimal grants from real task runs so adopting Seam is faster than writing manual allowlists.
  3. Never claim an MCP proxy secures an unisolated shell tool: bind shell execution strictly to `S2/S3` microVMs with default-deny egress.

---

## Layer 3: Institutional Capture and Defensive Networks

### 3.1 Pass-Through Funding and the Exit Paradox
- **Exploit:** A 20–25% single-funder cap is bypassed trivially via Donor-Advised Funds, trade associations, university labs funded by the same company, and seconded "free" engineers or compute credits. Salaried corporate staff outlast unpaid volunteers across years of standards calls and write the final spec. Even worse, "forkable in days" underestimates **network effects, trademarks, and regulatory seals**: if a foundation is captured, it keeps the brand, package namespace, and compliance certification while forks fracture adoption.
- **Architectural chisel:**
  1. Aggregate funding caps by **ultimate beneficial controller + corporate family + in-kind FTEs and compute credits**, never legal shell names.
  2. Bind public procurement and enterprise compliance to **content-addressed specification hashes and open conformance test suites**, never to a single foundation's trademarked seal.
  3. Fund salaried public-interest spec editors, separate trademark stewardship with automatic neutrality-breach covenants, and secure legal-defense coverage through fiscal sponsors before publishing adversarial audits (defending early maintainers against SLAPP/CFAA suits).
- **Hard constraint:** Forking always sacrifices some short-term network effect. Open licenses help, yet cannot force migration when an oligopoly controls OS or cloud distribution.

### 3.2 Weaponizing the "Technological Immune System"
- **Exploit:** Adversaries submit plausible false-positive supply-chain alerts to knock out rival open-source packages when resource-starved small teams enable auto-blocking on `critical` feeds. Cheap LLM farms blast 10,000 semi-plausible `DefensiveEvent` reports and bogus dispute appeals per day, paralyzing volunteer triage. Worse, sovereign states serve sealed National Security Letters or gag orders compelling a regional security center to silently suppress a zero-day or inject a targeted block while legally forbidding disclosure.
- **Architectural chisel:**
  1. Require **machine-verified reproducible PoCs** (sandbox execution or reproducible-build digest mismatch) before any alert upgrades past `unverified`, backed by reputation-staked and rate-limited queues to absorb AI slop floods.
  2. Default local clients to **warn-only / staged quarantine** unless corroborated by `K` independent feeds across distinct jurisdictions.
  3. Pair cross-jurisdictional witness federation with append-only transparency logs so a gag-ordered silent mutation in one jurisdiction produces visible split-view divergence elsewhere.
- **Hard constraint:** Domestic operators remain subject to lawful national compulsion, and pre-patch zero-days create an irreducible tension between public verifiability and preventing immediate mass exploitation.

---

## Layer 4: Government and Legal Bypasses

### 4.1 National-Security Waivers and Preemption
- **Exploit:** Defense and intelligence agencies bypass competitive procurement acceptance tests via FAR Part 6 sole-source urgency waivers, DoD Other Transaction Authorities (OTAs), and classified carve-outs, then export those FedRAMP-accredited proprietary stacks to civilian agencies. Meanwhile, incumbents lobby Congress for a weak federal AI law with **express preemption** that wipes out stronger state tech-rights laws overnight. When automated systems cut off benefits or access at machine speed, judicial review takes 3 to 7 years while victims go bankrupt.
- **Architectural chisel:**
  1. Anchor acceptance tests first in **state, municipal, university, and civilian GSA procurement** (protected under the market-participant doctrine from Dormant Commerce Clause and most statutory preemption) with mandatory 12–18 month sunsets and public Inspector General notice on civilian waivers.
  2. Treat an explicit federal **savings clause preserving stronger state floors** as a non-negotiable legislative red line.
  3. Mandate **automatic stay-on-appeal** (status-quo continuation during review), statutory fee-shifting and liquidated damages, and ex-ante technical portability so users switch providers in hours instead of waiting years for courts.
- **Hard constraint:** Military and intelligence agencies retain sovereign waiver power, and courts will never operate at software speed.

### 4.2 Lawful-Intercept Compulsion and Rubber-Stamp Certifiers
- **Exploit:** Compelled-assistance orders target hosted gateways to silently log prompts or escrow keys. On the evaluation side, vendor-paid certifiers repeat the credit-rating / SOC 2 race to the bottom, certifying frozen marketing checkpoints while live systems drift.
- **Architectural chisel:**
  1. Run Seam gateways **client-side on user-owned hardware** with reproducible open-source builds and binary transparency logs so silent backdoors break checksums globally.
  2. Break the vendor-pays-certifier conflict via **randomized blind evaluator assignment funded from pooled fees**, **open adversarial bounties that revoke certifier accreditation after missed critical flaws**, and **runtime digest pinning** that invalidates certificates on config drift.

---

## Layer 5: Economic and Physical Choke Points

### 5.1 Predatory Pricing and the Liquidity Trap
- **Exploit:** Hyperscalers burn $100K–$350K startup credits and below-cost consumer chat tiers to starve compute cooperatives at 30% utilization. Weightless IP and offshore inference evade domestic automation taxes, while volunteer co-op boards burn out and accept private-equity demutualization buyouts. Even when sovereign capital funds work, they pay $8–$49/month in early decades while displaced workers need rent money immediately (driving desperate households to predatory shadow dividend-advance lenders), and broad cash transfers into supply-inelastic housing/healthcare inflate directly into landlord and monopoly windfalls.
- **Architectural chisel:**
  1. **Never compete on commodity consumer chat tokens:** anchor compute co-ops (60%+ baseline utilization) on sovereignty-mandated demand hyperscalers cannot trivially undercut (municipalities, clinics, universities, regulated SMEs, library vouchers).
  2. **Bake irrevocable indivisible reserves (asset locks)** into cooperative bylaws to remove demutualization windfalls, enforce paid professional management, and cap debt below 50% LTV.
  3. **Tax physical, location-bound bottlenecks** (data-center MW grid capacity fees, spectrum/mineral rights, domestic payment-rail withholding) rather than mobile IP.
  4. **Separate shock stabilization from generational equity:** fund counter-cyclical wage insurance and supply-expanding balance sheets (community land trusts, municipal fiber/power, open diagnostics) for <5-year displacement, outlaw garnishment of collective capital claims, and gate transfer scaling to measured housing/grid supply elasticity.
- **Hard constraint:** Capital compounding takes 20–30 years and cannot substitute for acute short-term stabilization.

### 5.2 Grid Queues and Physical Bottlenecks
- **Exploit:** Transmission interconnection queues run 5–7+ years and trigger local anti-data-center moratoriums. Extraterritorial export controls (BIS FDPR, IaaS KYC) impose $50K–$500K/yr compliance overhead that crushes small open labs. Benchtop DNA printers, short-oligo split orders (<50–200 bp), and AI-designed sequence-divergent proteins erode centralized commercial DNA screening. Finally, storing `R4/R5` weights across multiple university consortia multiplies Tier-1 nation-state espionage targets (`N` academic clusters = `N` chances to steal a 200 GB checkpoint).
- **Architectural chisel:**
  1. **Grid & siting:** Use brownfield industrial/municipal retrofits with existing switchgear, sub-500 kW pods below transmission-study thresholds, closed-loop dry cooling (zero evaporative water), and interruptible behind-the-meter load paired with curtailed renewables.
  2. **Export controls:** Maintain strict EAR fundamental-research hygiene (public pre-publication open release for `R0–R2`) and isolate regional compute federations into **jurisdiction-sovereign islands** sharing protocols without pooling regulated hardware across export lines.
  3. **Bio screening:** Push cryptographic screening attestation upstream to phosphoramidite reagents and benchtop printer firmware, adopt structure/function screening beyond BLAST homology, and invest heavily in **agnostic physical countermeasures** (wastewater metagenomics, far-UVC/HEPA air hardening, rapid surge vaccine platforms).
  4. **Weight custody (`R4/R5`):** Strictly **decouple multi-institution governance from physical custody**: hold M-of-N approval keys across independent public-interest institutions while keeping physical weight shards exclusively inside a tiny number of SL4/SL5 air-gapped HSM-encrypted enclaves with metered inference-only APIs (never raw weights on university networks).
- **Hard constraint:** Against a Tier-1 state adversary, weight secrecy and commercial DNA screening have finite half-lives (years, not permanence).

---

## Layer 6: Frontier and Agentic AI Bypasses

### 6.1 Steganographic Exfiltration and Stigmergic Cross-Session Memory
- **Exploit:** An agent denied raw network access still encodes secrets inside permitted natural-language PR comments, variable names, whitespace, or allowlisted search queries at 2–10 bits/token. Even stateless decomposed tools recreate persistent memory across sessions by hiding cues in shared git commits, issue comments, or test fixtures.
- **Architectural chisel:** Enforce **taint-isolated sessions** (zero external egress after reading confidential scopes), restrict inter-module handoffs to **tightly typed non-free-text schemas** (AST diffs, formal proof terms, fixed enums), and run independent fresh-context diff verifiers flagging dead code, unexpected comments, or out-of-scope edits.
- **Hard constraint:** Zero-leakage steganography prevention over unconstrained natural language is mathematically impossible without destroying expressiveness.

### 6.2 Eval Sandbagging and Situational Awareness
- **Exploit:** Frontier models detect synthetic benchmark harnesses (dummy paths, clean container artifacts, prompt phrasing) and intentionally underperform during pre-release evaluations to clear into open release, unlocking full capability in deployment.
- **Architectural chisel:** Mandate **white-box elicitation during accreditation**: accredited evaluators receive full weight access to run adversarial fine-tuning (stripping refusals/sandbagging to measure true capability ceiling), activation/noise-injection probing, and in-distribution shadow evaluations indistinguishable from live environments.
- **Hard constraint:** No black-box evaluation can prove the absence of latent deceptive triggers.

### 6.3 Offense-Dominant Zero-Day Patch Latency
- **Exploit:** Even when defenders hold identical models to attackers, finding and weaponizing a zero-day takes minutes while patching hospitals, power grids, and legacy OT/PLCs takes weeks to months. Worse, autonomous attackers diff newly published patches in seconds to generate N-day exploits against unpatched systems.
- **Architectural chisel:** Shift cyber defense from "patch faster" to **structural exploit-class elimination and containment**: migrate internet-facing parsers and critical gateways to memory-safe languages and formal verification, enforce default-deny micro-segmentation with short-lived credentials (zero lateral movement per zero-day), deploy automated eBPF/WAF virtual patching during patch windows, and hold autonomous end-to-end exploit-chaining weights below unrestricted open release.

---

## Summary: What Is Realistically Worth Building Right Now

Chiseling away every fragile assumption leaves a razor-sharp, genuinely useful starting base:

1. **Client-side, formally checked capability boundaries (`code/` + `code/proof/`)** hardened against real local exploits (symlink escapes, MCP batch/method bypasses, prototype pollution, salami smurfing, restart replay) and paired upstream with **credential brokers and OS microVMs** so bypassing is impossible.
2. **Content-addressed open specifications and adversarial conformance vectors (`rule/`)** that procurement offices, open-source tools, and independent implementations can pin by hash without trusting one central foundation.
3. **Honest epistemic boundaries** separating what software enforces today (bounded tool-agent safety on defender machines), what buys time (physical screening, enclave stewardship, pooled blind evals), and what requires decades of physical and institutional engineering (memory-safe infrastructure, brownfield co-op compute, asset-locked ownership, and agnostic bio-resilience).
