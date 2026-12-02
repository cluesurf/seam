# Agent Security Architecture

Establishing an independent, enforceable machine authorization architecture through which increasingly capable AI systems can execute useful work without acquiring unchecked operational authority.

Intelligence, identity, authorization, execution, and oversight belong to separate architectural primitives. An AI model may reason over complex codebases, markets, or scientific literature while holding zero direct credentials to money, production servers, private repositories, or physical actuators. **Seam** enforces this boundary outside model weights so safety survives model swaps, prompt injection, buggy planners, and multi-agent delegation.

---

## 1. Two-Boundary Threat Model

Naive agent-security designs warn that adversaries can run unrestricted open models on private hardware, then prescribe capability sandboxes and spending caps as the remedy. An attacker operating private GPUs will never install or obey a defender's gateway. Seam therefore splits its threat model across two distinct security boundaries (see [gaps-and-fixes.md](gaps-and-fixes.md)):

```text
+-----------------------------------------------------------------------+
| BOUNDARY A: INTERNAL EXECUTION BOUNDARY (Seam Gateways Run Here)      |
| Machines, accounts, repos, budgets, and infrastructure owned by       |
| defenders. Defends against buggy agents, prompt injection, runaway    |
| subagent trees, confused deputies, and compromised tool plugins.      |
+-----------------------------------------------------------------------+
                                   |
                       Network / Supply Chain / Physical
                                   v
+-----------------------------------------------------------------------+
| BOUNDARY B: EXTERNAL ADVERSARY BOUNDARY (Seam Cannot Run Here)        |
| Attacker-owned GPUs running unrestricted models. Defended via target  |
| hardening, memory-safe and verified software, cryptographic auth at   |
| every network edge, rapid patching, and physical screening (Ch. 09).  |
+-----------------------------------------------------------------------+
```

Within Boundary A, agent safety spans four distinct dimensions:

| Dimension | Governing property |
| --- | --- |
| Intelligence | Problem-solving and planning capacity of the model |
| Objectives | Goals pursued during inference and tool selection |
| Authority | Signed permissions and budgets granted to the workload |
| Execution | Concrete digital, financial, or physical effects produced |

A benign model with excessive permissions causes severe damage through ordinary mistakes. A compromised or adversarial model causes minimal harm when confined to an isolated execution boundary with attenuated capabilities.

### Explicit Security Assumptions

Seam assumes at every interface that:
- The AI model may be mistaken, manipulated by untrusted content, or actively adversarial.
- Documents, web pages, emails, repository diffs, and tool outputs may carry prompt-injection payloads.
- Agents may probe for vulnerabilities in surrounding tools, parsers, or runtimes.
- Individual security controls and human administrators can fail or become compromised.
- Individually permitted actions can compose into unintended aggregate effects.

### Threat Taxonomy

| Threat | Mechanism | Primary Seam Control |
| --- | --- | --- |
| Prompt injection | Untrusted data steers model tool calls | External authorization and parameter-bound approvals |
| Credential compromise | Model reads or exfiltrates raw secrets | Upstream credential brokering outside agent workspaces and developer hosts |
| Excessive permissions | Coarse roles grant wide standing access | Single-task scoped `CapabilityGrant` |
| Confused deputy | Authorized tool executes unintended request | Context-bound capabilities and digest-pinned tool manifests |
| Privilege escalation | Subagent claims wider scope than parent | Strict delegation attenuation (`A_child ⊆ A_parent`) |
| Data exfiltration | Sensitive files leave authorized zones | Irreversible session taint partitioning and egress allowlists |
| Resource exhaustion | Loop or swarm drains compute or funds | Atomic budget reservation (`B = C + R + A`) with server-computed minimum costs |
| Uncontrolled replication | Agent spawns unbounded workers | Provisioning authority and instance-count caps |
| Financial misuse | Unauthorized purchases or transfers | Integer minor-unit ledgers and merchant allowlists |
| Threshold smurfing | Many sub-threshold calls evade single-action caps | Rolling-window cumulative approval thresholds at root-grant and principal scope |
| Physical hazard | Unsafe motion or industrial command | Independent hardware safety controllers (IEC 61508) |
| Supply-chain compromise | Malicious dependency or tool update | Digest-pinned `ToolManifest` and `tools/list` schema pinning |
| Memory poisoning | Untrusted text persists as instruction | Provenance-tagged `MemoryRecord` with taint isolation |
| Collusion and aggregation | Multiple agents combine small grants | Account-level and resource-owner aggregate caps |
| Approval fatigue | User clicks through high-volume prompts | Silent bounded allowlists plus structured gateway diffs |
| Developer proxy bypass | Engineers or scripts bypass local proxy wrapper | Upstream credential-broker enforcement (unproxied calls return HTTP 401) |
| Deceptive reporting | Agent misstates what occurred | Independent `ActionReceipt` recorded by execution layer |
| Institutional capture | Gateway becomes global surveillance tool | Federated trust domains with zero global personal registry |

---

## 2. Five-Layer Architectural Separation

Seam separates operational control into five independently governed trust layers. In high-risk deployments, distinct processes, hosts, keys, or organizations enforce each layer.

```text
  [1. Intelligence]   Model proposes structured ActionProposal
          |           Restriction: holds zero execution keys or grant minting rights
          v
  [2. Identity]       Authenticates TrustDomain -> Principal -> Agent -> Instance -> Session
          |           Restriction: proves who acts, grants zero action authority
          v
  [3. Authorization]  Verifies CapabilityGrant chain, Policy, BudgetLedger, ApprovalToken
          |           Restriction: emits signed ActionDecision, executes zero side effects
          v
  [4. Execution]      Isolated runtime + constrained adapter + credential broker
          |           Restriction: runs only approved digests, cannot widen scope
          v
  [5. Oversight]      Append-only ActionReceipt log, anomaly review, instant revocation
                      Restriction: can suspend and revoke, cannot silently rewrite policy
```

### Base Security Invariants

Six base invariants are mechanized in Seam's Lean 4 kernel ([`../code/proof/`](../code/proof/)), supplemented by four operational invariants:

| Invariant | Formal or Operational Requirement |
| --- | --- |
| No ambient authority | Protected transitions require a valid, unexpired, unrevoked grant covering exact action and resource |
| Strict delegation attenuation | Child verbs, resource scopes, expiration, and depth are strict subsets of parent authority |
| Atomic budget conservation | Across reserve, commit, release, and delegation, `committed + reserved + available = rootBudget` holds strictly |
| Revocation monotonicity | Revoking a grant immediately invalidates the grant and every descendant in its ancestry tree |
| Parameter-hash binding | Human approval binds to `SHA-256(RFC8785(parameters))` so arguments cannot mutate post-approval |
| No self-escalation | Executing workloads have no transition path to mint root grants, alter policy, or edit revocations |
| Credential non-exposure | Underlying service secrets stay inside upstream credential brokers so bypassing Seam fails with HTTP 401 |
| Durable state persistence | Revocations, consumed approval nonces, taint flags, and ledger balances persist atomically across restarts |
| Irreversible taint partitioning | Reading any confidential resource scope permanently drops external-egress and public-write verbs for that session |
| Idempotent settlement | Scoped idempotency keys and `unknown`-outcome reconciliation prevent duplicate external effects |
| Independent evidence | Mediated actions emit hash-chained receipts outside the executing agent's write scope |
| Proportionate containment | Compromised instances isolate cleanly without disabling unrelated workloads or domains |

---

## 3. Federated Identity Without Surveillance

An agent never inherits the full ambient identity of its human operator. Seam models six distinct identity tiers so revoking one compromised process never disables an organization, and revoking a persistent agent never leaves orphan session tokens valid:

1. **Trust domain** (`TrustDomain`): Independently administered organization, cooperative, or local host authority.
2. **Accountable principal** (`PrincipalId`): Human user, enterprise, cooperative, or public institution bearing responsibility.
3. **Agent identity** (`AgentId`): Persistent software identity tied to an artifact digest and public key.
4. **Execution instance** (`InstanceId`): Short-lived workload process attested by platform infrastructure (SPIFFE/SPIRE).
5. **Task session** (`SessionId`): Bounded execution window with explicit resource leases and expiration.
6. **Action request** (`RequestId`): Individually attributable, nonce-protected operation proposal.

### Existing Cryptographic Foundations

Seam builds directly on established standards rather than inventing bespoke cryptography: SPIFFE/SPIRE for workload attestation, X.509 and mTLS for authenticated service channels, OAuth 2.0 Rich Authorization Requests (RFC 9396) and DPoP for sender-constrained tokens, WebAuthn for hardware-backed human approvals, TPM/HSM key custody, and Sigstore for artifact signing.

```ts
export interface AgentIdentity {
  version: "1.0"
  id: string
  trustDomain: string
  owner: string
  operator: string
  accountableOrganization?: string
  publicKeyRef: string
  runtime: {
    platform: string
    artifactDigest: string
    attestationRef?: string
  }
  createdAt: string
  expiresAt?: string
  status: "active" | "suspended" | "revoked" | "retired"
}
```

### Anti-Surveillance Architecture

Seam explicitly rejects any compulsory global registry of AI agents or individual users. Local devices and organizations operate independent trust domains and establish bilateral federation only where cross-domain resource access is desired. Running a local model on personal hardware requires zero external registration. External APIs retain full authority to require authentication before exposing their own protected endpoints.

---

## 4. Scoped Capabilities and Atomic Budgets

Coarse role-based permissions (`developer`, `admin`, `accountant`) expose thousands of unrelated endpoints to prompt injection. Seam replaces ambient roles with signed, short-lived `CapabilityGrant` objects referencing a restricted, mechanically checkable constraint language (avoiding arbitrary executable code inside policies so attenuation remains decidable).

```ts
export interface ResourceAmount {
  unit: "usd_minor" | "cpu_ms" | "gpu_s" | "bytes" | "calls"
  value: string // exact integer string, never floating point
}

export type Constraint =
  | { type: "maxCalls"; value: number }
  | { type: "maxBytes"; value: number }
  | { type: "maxAmountMinor"; value: string; currency: string }
  | { type: "allowedRecipients"; values: string[] }
  | { type: "allowedMethods"; values: string[] }
  | { type: "approvedWorkspace"; value: string }
  | { type: "approvalPolicy"; policyId: string }

export interface CapabilityGrant {
  version: "1.0"
  id: string
  issuer: string
  subject: string
  audience: string
  parentGrantId?: string
  permissions: Array<{
    action: string
    resource: string
    constraints: Constraint[]
  }>
  budgetId?: string
  delegation: {
    allowed: boolean
    remainingDepth: number
  }
  issuedAt: string
  notBefore: string
  expiresAt: string
  policyDigest: string
  confirmationKey?: string
}
```

### Formal Delegation Attenuation

Whenever a parent agent spawns a subordinate worker, the authorization layer verifies every monotonicity rule before issuing the child grant:

```text
  A_child  subset_of  A_parent      (verbs, canonical resources, and tighter constraints)
  T_child  <=         T_parent      (child expiration never exceeds parent expiration)
  D_child  <          D_parent      (remaining delegation depth strictly decreases)
  B_root   =          C + R + A     (committed + reserved + available across entire tree)
```

Signed budget tokens alone fail under concurrency because parallel workers can double-spend the same balance before settlement. Seam enforces budgets inside an authoritative transactional ledger (`BudgetLedger`) using atomic reserve-execute-settle steps:

1. **Compute minimum cost and reserve:** Compute mandatory **server-side minimum costs** per verb and payload (including exact `bytes_written` before any write and `tool_calls: 1` per invocation), reject empty or zero-cost reservations (`{}`), validate all resource unit names in null-prototype maps, and atomically move `requested` from `available` to `reserved` inside a serialized transaction.
2. **Execute:** Run the constrained external tool outside the database transaction lock using canonicalized resource targets.
3. **Settle:** Move `actual` from `reserved` to `committed` and return `reserved - actual` to `available`. Never refund completed side effects on post-execution overruns or external tool `isError` responses after a side-effecting call has been forwarded. On `unknown` outcome, hold the reservation pending external reconciliation rather than blindly retrying or double-spending.

### Transitive Revocation and Durable State Persistence

Every grant records its ancestor chain and revocation epoch. Revoking a parent grant invalidates all descendants on the next online check. Because distributed revocation across partitioned nodes cannot be instantaneous, offline grants carry strict short lifetimes and low impact caps, and high-consequence actions always require live authorization checks.

Gateways MUST NOT hold revocations, consumed approval nonces, rolling cumulative spend totals, session taint flags, or ledger balances solely in volatile RAM. Atomic **durable state persistence** reloaded on startup ensures that crashes or restarts can never revive revoked grants, replay unexpired `ApprovalToken` nonces, clear session taint, or reset budgets back to 100%.

### Irreversible Session Taint Partitioning

A silent workspace allowlist still allows exfiltration if the same session can both read confidential files and write to external URLs or public pull requests. Seam enforces **irreversible session taint partitioning**: the moment a session reads a confidential resource scope, its active grant permanently sheds all external-egress and public-write verbs for the remainder of that session. Workflows that must process sensitive inputs and emit external outputs split into separate sessions bridged by a deterministic sanitizer or typed schema verifier.

---

## 5. Solving Approval Fatigue and Social Engineering

Requiring human sign-off on every agent step fails in production: operators bombarded with fifty popups a day approve them mechanically, and persuasive models craft reassuring prose to disguise destructive commands (see [gaps-and-fixes.md](gaps-and-fixes.md), Gap 5). Seam restructures human-in-the-loop controls into four concrete rules:

| Risk Tier | Operational Behavior | Human Interruption |
| --- | --- | --- |
| Bounded reversible work | Narrow workspace writes, read-only queries, test runs inside small budgets | Zero popups (silent deterministic allowlist) |
| Boundary-crossing writes | External HTTP posts, email sends, new API scopes, spending above threshold | Structured gateway approval prompt |
| Irreversible or privileged actions | Production deploys, credential rotation, policy edits, large fund transfers | Dual-key independent approvers plus cooling-off window |
| Safety-critical physical commands | Industrial actuators, medical devices, grid equipment | Qualified engineering controller plus hardware interlocks |

### Parameter-Hash-Bound Approvals and Rolling Cumulative Thresholds

Per-action approval thresholds alone are vulnerable to **threshold-smurfing ("salami") attacks**: a `$25` per-action threshold inside a `$500` grant lets a hijacked agent execute twenty silent `$24.99` transfers with zero human prompts. Seam pairs per-action caps with **rolling-window cumulative approval thresholds** tracked at the root-grant and principal level so aggregate silent spend across a window triggers human sign-off even when every individual call stays below the single-action cap.

To block prompt-injection social engineering at the approval screen:
1. **Trusted rendering:** The approval UI renders directly from the gateway's parsed canonical parameters and immutable `ToolManifest` metadata, never from free-form justification strings written by the AI, and rejects opaque minified or binary blobs from single-click approval.
2. **Cryptographic parameter binding:** The human signs an `ApprovalToken` (via WebAuthn or hardware-backed key stored outside the agent's OS user boundary) over `paramsDigest = SHA-256(RFC8785(canonicalActionProposal))`.
3. **Strict execution match:** Before execution, the adapter recomputes `paramsDigest`. Any single-byte mutation to recipient, amount, path, or target invalidates the approval and fails closed.

```ts
export interface ApprovalToken {
  version: "1.0"
  id: string
  actionId: string
  paramsDigest: string
  toolManifestDigest: string
  approverId: string
  secondApproverId?: string
  coolingOffUntil?: string
  approvedAt: string
  expiresAt: string
  signature: string
}
```

---

## 6. Isolated Runtimes and Execution Lifecycle

Agent code, generated scripts, downloaded dependencies, and retrieved documents run inside untrusted sandboxes. Control planes may be written in TypeScript, while OS and kernel isolation relies on dedicated native boundaries rather than JavaScript wrappers.

### Isolation Profiles

| Profile | Intended Workload | Reference Isolation Mechanism |
| --- | --- | --- |
| `S0` | Trusted read-only query | Separate unprivileged OS process |
| `S1` | Bounded computation | Linux namespaces, seccomp, cgroups, WebAssembly/WASI |
| `S2` | Untrusted generated code | Rootless container with gVisor or Firecracker microVM |
| `S3` | Sensitive organizational workflow | MicroVM plus dedicated egress proxy and credential broker |
| `S4` | High-consequence security evaluation | Dedicated physical host with strict network mediation |
| `S5` | Frontier or hazardous research | Air-gapped hardware with manual artifact transfer |

Default runtime posture denies root privileges, host filesystem mounts, container sockets, host credentials, arbitrary outbound networking, and cross-agent visibility.

Filesystem adapters MUST walk every path segment using `lstatSync` and `readlinkSync` (never trusting `existsSync`, which returns `false` on dangling symlinks pointing outside the workspace), reject any existing or dangling symlink resolving outside `workspaceRoot` or targeting sensitive files (`.env*`, `.envrc`, `.npmrc`, `.netrc`, `.git/config`, `*.key`, `*.pem`), and open files with `O_NOFOLLOW` (paired with `openat2`/`RESOLVE_BENEATH` or microVM mounts in production). Network canonicalizers MUST reject percent-encoded traversal and separator sequences (`%2e`, `%2f`, `%5c`) and embedded URL userinfo (`username:password@`) before prefix matching, then evaluate resolved IP addresses and redirect targets to block SSRF against cloud metadata endpoints and private subnets.

### Making Proxy Bypass Impossible via Upstream Credential Brokers

Policy-only local proxies fail under operational pressure when developers edit `mcp.json` to call downstream tools directly or grant an unisolated `run_shell` tool that reads local secrets and curls arbitrary endpoints. Production deployments enforce Seam architecturally through two rules:
- **Upstream credential-broker enforcement:** Remove raw cloud, git, and API credentials from developer laptops, agent workspaces, and CI runners so only the upstream credential broker and egress gateway hold live tokens. Any attempt to bypass Seam directly fails closed with HTTP 401.
- **MicroVM containment for shell tools:** Never claim an MCP stdio proxy secures an unsandboxed shell command. Bind shell execution strictly to `S2`/`S3` microVMs with default-deny egress, minimal `env` allowlists, and pinned `cwd: workspaceRoot`.

### Ten-Step Execution Lifecycle

Seam wraps existing tool ecosystems (MCP, A2A, OpenAPI) through immutable digest-pinned `ToolManifest` declarations, explicit `--root-key` trust roots (never self-trusting keys embedded in untrusted grants), strict MCP method allowlists (explicitly gating `tools/call`, `resources/read`, and `prompts/get`, blocking JSON-RPC batch arrays and server-initiated `sampling/*` or `elicitation/*`, pinning `tools/list` schema digests, forwarding canonicalized `resolved_resource`, and spawning downstream servers with minimal `env` allowlists and `cwd: workspaceRoot`), and a uniform ten-step pipeline:

```text
 1. Authenticate   Verify sender mTLS/DPoP identity and active instance status
 2. Validate       Enforce strict JSON Schema with unknown-field rejection
 3. Resolve        Load immutable ToolManifest matching toolManifestDigest
 4. Authorize      Verify CapabilityGrant signature, ancestry, expiry, and revocation
 5. Policy Check   Evaluate deterministic deny-by-default SecurityPolicy
 6. Reserve        Atomically lock required resources in BudgetLedger
 7. Verify/Approve Confirm required VerificationEvidence and human ApprovalToken
 8. Bind Digest    Confirm paramsDigest and cooling-off window match exact proposal
 9. Execute        Invoke constrained adapter with brokered short-lived credentials
10. Settle & Log   Commit actual usage, reconcile unknown outcomes, append ActionReceipt
```

```ts
export interface ActionProposal {
  version: "1.0"
  id: string
  tenantId: string
  agentId: string
  instanceId: string
  sessionId: string
  capabilityId: string
  toolId: string
  toolManifestDigest: string
  action: string
  resource: string
  parameters: Record<string, unknown>
  idempotencyKey: string
  nonce: string
  createdAt: string
  expiresAt: string
}

export interface ActionReceipt {
  version: "1.0"
  id: string
  actionId: string
  paramsDigest: string
  decisionDigest: string
  executorId: string
  startedAt: string
  completedAt?: string
  outcome: "succeeded" | "failed" | "canceled" | "unknown"
  actualUsage: ResourceAmount[]
  resultDigest?: string
  externalRef?: string
  prevReceiptHash: string
  receiptHash: string
}
```

### Domain Execution Boundaries

- **Financial controls (`PaymentProposal`):** Store all currency amounts as exact integer minor units. Enforce per-transaction caps, authoritative daily and lifetime ledgers, beneficiary allowlists, prohibition of unapproved recurring obligations or credit lines, and reconciliation with existing payment processors or corporate treasuries.
- **Physical machinery (`PhysicalTaskProposal`):** AI planners select bounded validated tasks referencing pre-engineered operating profiles. Qualified motion controllers, PLCs, and independent hardware functional safety systems (ISO 12100, ISO 13849, ISO 10218, IEC 61508, ISA/IEC 62443) enforce speed, force, and emergency stops without depending on AI software liveness.
- **Memory hygiene (`MemoryRecord`):** Partition task context, user preferences, project documents, and restricted records. Exclude raw secrets and authorization policies from agent-writable memory. Tag every stored record with cryptographic provenance and `interpretation` (`"untrustedContent" | "userPreference" | "verifiedFact" | "taskArtifact"`) so retrieved text cannot silently acquire instruction privilege.
- **Inter-agent messaging (`AgentMessage`):** Separate `information`, `request`, `response`, `delegation`, `notification`, and `revocation`. Every receiving agent treats peer messages as untrusted external input subject to local authorization and resource-owner aggregate caps.
- **Bounded replication:** Provisioning additional worker instances routes through an independent provisioning authority checking active instance caps, remaining delegation depth, and pre-reserved sub-budgets before launching containers or VMs.

---

## 7. Incident Response and Proportionate Governance

### Severity Tiers and Six-Stage Containment

| Severity | Trigger Condition | Proportionate Containment |
| --- | --- | --- |
| `SEV-4` | Routine policy denial | Record audit event and monitor frequency |
| `SEV-3` | Repeated anomalous workflow calls | Narrow session scope and inspect traces |
| `SEV-2` | Suspected runtime or token compromise | Suspend instance, revoke session grants, isolate network |
| `SEV-1` | Confirmed unauthorized external effect | Revoke agent tree, freeze downstream accounts, reconcile state |
| `SEV-0` | Systemic or physical safety hazard | Sector-specific emergency response and hardware safe-state |

Containment escalates proportionately across six granularities: single action cancellation, grant tree revocation, session suspension, instance isolation, persistent agent suspension, and cross-domain federation suspension.

### Privacy-Preserving Audits

Audit logs record operational accountability (agent ID, action verb, canonical resource ID, decision digest, resource usage, external transaction reference) while excluding raw private prompts, confidential user documents, and authentication secrets by default.

### Verification Ladder and Rollout

Seam pairs its minimal TypeScript gateway and PostgreSQL/local ledger with a seven-tier verification pyramid: strict schema validation (`V0`), unit tests (`V1`), integration tests (`V2`), property-based fuzzing (`V3`), concurrency and state-machine testing (`V4`), independent adversarial security audits (`V5`), and pure Lean 4 proofs plus differential trace checking (`V6`, detailed in [11-formal-assurance.md](11-formal-assurance.md)). Normative conformance vectors test every rejection path as rigorously as allowed paths.

Regulatory adoption should remain strictly risk-proportionate: ordinary local models and personal assistants operate under baseline private computing rights, whereas enterprise financial agents, critical infrastructure automation, and physical robotics carry verifiable identity, least-privilege authorization, revocation, and independent assurance obligations.

---

## 8. Epistemic Status and Open Limits

| Claim or Component | Epistemic Class | Scope and Remaining Limits |
| --- | --- | --- |
| Six authorization invariants (attenuation, conservation, revocation, digest binding) | **Formal result** | Machine-checked in Lean 4 over the abstract kernel model, conditional on OS and runtime TCB |
| Local capability gateway, Ed25519 signing, atomic ledger, MCP proxy, receipt chain | **Tested implementation** | Verified by automated unit, concurrency, and adversarial test vectors |
| Federated multi-organization trust domains and production PostgreSQL control plane | **Engineering design** | Specified here and in `rule/protocol.md`, requiring independent multi-vendor deployments |
| Risk-proportionate procurement and statutory authorization mandates | **Institutional proposal** | Requires standards-body alignment, public procurement pilots, and legal review |
| Semantic verification of arbitrary natural-language intent | **Open problem** | Rules verify structured parameters, not every subtle real-world meaning of text |
| Covert information channels and compositional multi-step harm | **Open problem** | Fine-grained free-text information-flow tracking remains incomplete, making domain partitioning necessary |
| Persuasion against human approvers despite structured UI | **Open problem** | Gateway-rendered diffs and cooling-off windows reduce manipulation but cannot eliminate human error |
| Attacker-owned private hardware and arbitrary superintelligence | **Open problem** | Outside Boundary A, addressed through target defense ([09-immune-system.md](09-immune-system.md)) and frontier controls ([10-frontier-safety.md](10-frontier-safety.md)) |
