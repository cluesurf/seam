# Keel Machine Authorization Protocol v0.1

**Status:** Draft Reference Specification (`v0.1`)
**License:** MIT (code and schemas) / CC-BY-4.0 (specification text)

This specification defines the normative wire formats, cryptographic signing rules, attenuation invariants, atomic budget ledger transitions, parameter-bound human approval checks, transitive revocation semantics, hash-chained audit receipts, and Model Context Protocol (MCP) stdio proxy bindings for Keel `v0.1`.

The key words `MUST`, `MUST NOT`, `REQUIRED`, `SHALL`, `SHOULD`, and `MAY` in this document are to be interpreted as described in RFC 2119.

---

## 1. Architecture and Security Boundary

Keel enforces operational safety outside AI model weights across five strictly separated roles:

```text
[1. Intelligence]   Proposes tool calls and parameters (holds zero execution keys)
        |
        v
[2. Identity]       Authenticates grant issuer, agent subject, approver, and gateway keys
        |
        v
[3. Authorization]  Verifies grant chain, expiry, revocation, scope, approval, and budget
        |
        v
[4. Execution]      Isolated adapter runs only approved actions inside bounded workspace
        |
        v
[5. Oversight]      Emits signed hash-chained EvidenceRecord and processes instant revocation
```

### Threat Model and Explicit Scope Boundaries

Conformant implementations defend **internal defender-controlled execution boundaries**: protecting workstations, servers, repositories, APIs, credentials, and financial budgets owned by an operator against prompt-injected agents, buggy tool calls, runaway subagent delegation trees, and compromised downstream plugins.

| Threat class | In scope for Keel v0.1 | Enforcement mechanism |
| --- | --- | --- |
| Ambient authority or missing grant | Yes | Fail-closed denial on missing, unsigned, or untrusted grant (explicit `--root-key` required) |
| Subagent privilege or budget escalation | Yes | Strict attenuation checks, server-computed minimum costs, and atomic ledger carving |
| Concurrent subagent double-spend | Yes | All-or-nothing null-prototype integer `reserve` / `commit` / `release` ledger |
| Threshold smurfing ("salami" attacks) | Yes | Rolling-window cumulative approval thresholds at root-grant and principal scope |
| Confidential-to-egress exfiltration | Yes | Irreversible session taint partitioning (confidential reads drop egress and public-write verbs) |
| Parameter mutation after human approval | Yes | `ApprovalToken` bound to `SHA-256(canonicalJson(params))` |
| Approval token replay or restart reset | Yes | Durable atomic state persistence for revocations, used nonces, taint flags, and ledger balances |
| Post-revocation execution by child agents | Yes | Transitive ancestry revocation walk on every request |
| Filesystem escape via `..` or symlinks | Yes | Per-segment `lstatSync` + `readlinkSync` dangling-symlink rejection, `O_NOFOLLOW`, and expanded sensitive-file denylist |
| Percent-encoded URL prefix escape | Yes | Reject `%2e`, `%2f`, `%5c`, and embedded `username:password` userinfo prior to prefix checks |
| MCP batch, method, or schema-injection bypass | Yes | Reject JSON-RPC batch arrays and `sampling/*`/`elicitation/*`, enforce method allowlist, gate `resources/read` and `prompts/get`, pin `tools/list` schema digests |
| Silent audit log tampering or deletion | Yes | Append-only SHA-256 hash chain signed by persistent gateway Ed25519 key (explicit `--public-key` required on verify) |
| Developer or agent proxy bypass | **Upstream broker** | Remove raw secrets from hosts/CI so only upstream credential brokers hold live tokens (bypass returns HTTP 401) |
| Attacker running open weights on private GPUs | **Out of scope** | Requires target hardening and physical supply-chain controls |
| Compromised OS kernel or hardware beneath gateway | **Out of scope** | Requires microVM isolation, verified kernels, or hardware enclaves |
| Human social engineering at approval UI | **Partially mitigated** | Gateway renders raw parsed diffs (never agent free text) and blocks opaque blobs |

---

## 2. Cryptographic Primitives and Canonical Serialization

Implementations MUST NOT invent custom cryptographic primitives. Keel v0.1 uses standard SHA-256 (FIPS 180-4) and pure Ed25519 (RFC 8032).

### 2.1 Identifiers and Timestamps

- All object IDs (`grant_id`, `parent_grant_id`, `approval_id`, `nonce`, `receipt_id`, `revocation_id`, `reservation_id`) MUST be lowercase RFC 4122 **UUIDv4** strings. Time-ordered identifiers MUST NOT be used.
- All timestamps (`issued_at`, `expires_at`, `timestamp`, `revoked_at`) MUST be RFC 3339 UTC date-time strings (for example `2026-12-01T00:00:00.000Z`). Comparisons MUST evaluate exact epoch milliseconds.
- All action verbs, resource units, and reason codes MUST be `snake_case` matching `^[a-z][a-z0-9_]{0,63}$`.

### 2.2 Canonical JSON (`canonicalJson`)

Before hashing or signing, every JSON value MUST be serialized deterministically into UTF-8 bytes using `canonicalJson`:

1. `null` serializes as `null`. Booleans serialize as `true` or `false`.
2. Numbers MUST be finite. `NaN`, `Infinity`, and `-Infinity` MUST be rejected with an error. Negative zero (`-0`) MUST normalize to `0`. Safe integers serialize in minimal base-10 decimal form with no exponent or trailing decimals.
3. Strings serialize using standard JSON double-quoted escaping (RFC 8259).
4. Arrays serialize as `[` followed by comma-separated canonical elements and `]` with zero insignificant whitespace.
5. Objects MUST omit properties whose value is `undefined`, reject duplicate keys on parse, and emit remaining keys sorted recursively in ascending UTF-16 code unit order separated by `:` and `,` with zero insignificant whitespace (`{"a":1,"b":2}`).

### 2.3 Hashing and Ed25519 Signing

- `sha256Hex(bytes)` returns the 64-character lowercase hexadecimal SHA-256 digest (`^[0-9a-f]{64}$`).
- `params_digest` MUST be computed as `sha256Hex(canonicalJson(params))` strictly over the structured tool/action parameters object. Advisory metadata (such as an agent's free-text justification) MUST be excluded from `params_digest`.
- Ed25519 public keys MUST be encoded as standard Base64 of DER-encoded SubjectPublicKeyInfo (SPKI).
- Ed25519 signatures MUST be encoded as standard Base64 of the raw 64-byte RFC 8032 signature. Verifiers MUST reject any signature whose decoded byte length is not exactly 64 bytes or whose key fails SPKI parsing.
- Every signature MUST apply a strict ASCII domain separation prefix terminated by LF (`0x0a`):

| Object type | `schema_version` | Domain prefix | Signed payload bytes (UTF-8) |
| --- | --- | --- | --- |
| `CapabilityGrant` | `keel.grant.v0.1` | `keel:grant:v0.1\n` | `prefix \|\| canonicalJson(grant_without_signature)` |
| `ApprovalToken` | `keel.approval.v0.1` | `keel:approval:v0.1\n` | `prefix \|\| canonicalJson(approval_without_signature)` |
| `EvidenceRecord` | `keel.receipt.v0.1` | `keel:receipt:v0.1\n` | `prefix \|\| receipt_hash` |
| `RevocationRecord` | `keel.revocation.v0.1` | `keel:revocation:v0.1\n` | `prefix \|\| canonicalJson(revocation_without_signature)` |

---

## 3. Normative Data Primitives

JSON Schema Draft 2020-12 definitions live in [`rule/schema/`](schema/). Unknown fields MUST be rejected (`additionalProperties: false`).

### 3.1 `ResourceAmount`

Represents an exact non-negative integer quantity of one resource unit. Floating-point money or quota math is strictly forbidden.

```json
{
  "unit": "usd_cents",
  "amount": 500
}
```

- `unit`: `string` matching `^[a-z][a-z0-9_]{0,63}$` (standard units: `usd_cents`, `tool_calls`, `compute_ms`, `bytes_written`, `external_requests`).
- `amount`: integer satisfying `0 <= amount <= 9007199254740991` (`2^53 - 1`).
- Arrays of `ResourceAmount` MUST NOT contain duplicate `unit` entries.

### 3.2 `CapabilityGrant`

A signed, time-bounded, resource-bounded authority token authorizing a single task or attenuated subtask.

| Field | Type | Normative requirement |
| --- | --- | --- |
| `schema_version` | `string` | MUST equal `"keel.grant.v0.1"` |
| `grant_id` | `uuid` | Unique UUIDv4 identifying this grant |
| `parent_grant_id` | `uuid \| null` | `null` for root grants, or parent `grant_id` for delegated grants |
| `issuer_id` | `string` | Non-empty issuer principal identifier (`1..128` chars) |
| `issuer_public_key` | `string` | Base64 DER SPKI Ed25519 public key of issuer |
| `subject_id` | `string` | Non-empty agent or instance identifier (`1..128` chars) |
| `subject_public_key` | `string \| null` | Optional Ed25519 public key allowing subject to sign child grants |
| `verbs` | `string[]` | Unique list of permitted `snake_case` action verbs |
| `resource_scopes` | `string[]` | Unique canonical workspace path prefixes or origin/path URL prefixes |
| `budget` | `ResourceAmount[]` | Exact initial integer limits assigned to this grant |
| `requires_approval_verbs` | `string[]` | Unique verbs always requiring a valid `ApprovalToken` |
| `approval_threshold` | `ResourceAmount[]` | Per-action cost ceiling above which an `ApprovalToken` is required |
| `cumulative_approval_threshold` | `ResourceAmount[]` | Optional rolling-window cumulative cost ceiling (with `cumulative_window_ms`) preventing threshold-smurfing across repeated sub-threshold calls |
| `confidential_scopes` | `string[]` | Optional resource prefixes whose read access permanently taints the session, shedding external-egress and public-write verbs |
| `issued_at` | `date-time` | Grant validity start timestamp (`issued_at <= expires_at`) |
| `expires_at` | `date-time` | Hard expiration timestamp |
| `signature` | `string` | Base64 Ed25519 signature over `keel:grant:v0.1\n` + canonical unsigned grant |

Root grants (`parent_grant_id === null`) MUST be signed by an `issuer_public_key` explicitly configured via operator-supplied trust roots (for example `--root-key`). Implementations MUST NEVER self-trust an `issuer_public_key` embedded inside an untrusted `CapabilityGrant` payload. Duplicate `grant_id` submissions MUST be rejected before any ledger or table mutation.

### 3.3 `ApprovalToken`

A single-use Ed25519-signed human approval cryptographically bound to one grant, verb, resource, and canonical parameter digest.

| Field | Type | Normative requirement |
| --- | --- | --- |
| `schema_version` | `string` | MUST equal `"keel.approval.v0.1"` |
| `approval_id` | `uuid` | Unique UUIDv4 identifying this approval |
| `grant_id` | `uuid` | Exact `grant_id` this approval authorizes |
| `verb` | `string` | Exact action verb approved |
| `resource` | `string` | Exact canonical resource target approved |
| `params_digest` | `hex64` | `sha256Hex(canonicalJson(params))` of approved parameters |
| `nonce` | `uuid` | Single-use anti-replay UUIDv4 nonce |
| `approver_id` | `string` | Human approver identifier (`1..128` chars) |
| `approver_public_key` | `string` | Base64 DER SPKI Ed25519 public key in gateway's trusted approver set |
| `issued_at` | `date-time` | Issuance timestamp |
| `expires_at` | `date-time` | Hard approval expiration timestamp |
| `signature` | `string` | Base64 Ed25519 signature over `keel:approval:v0.1\n` + canonical unsigned token |

### 3.4 `RevocationRecord`

Signed monotonic revocation directive used both for local revocation persistence and cross-process synchronization.

| Field | Type | Normative requirement |
| --- | --- | --- |
| `schema_version` | `string` | MUST equal `"keel.revocation.v0.1"` |
| `revocation_id` | `uuid` | Unique UUIDv4 identifying this revocation event |
| `target_grant_id` | `uuid` | Grant identifier being revoked |
| `scope` | `string` | MUST equal `"grant_and_descendants"` |
| `revoker_id` | `string` | Principal authorizing revocation |
| `revoker_public_key` | `string` | Base64 DER SPKI Ed25519 key of root issuer, ancestor issuer, or gateway admin |
| `reason_code` | `string` | `snake_case` reason code (for example `grant_revoked`) |
| `reason_detail` | `string` | Human-readable explanation |
| `revoked_at` | `date-time` | Effective revocation timestamp |
| `signature` | `string` | Base64 Ed25519 signature over `keel:revocation:v0.1\n` + canonical unsigned record |

### 3.5 `EvidenceRecord`

Append-only, hash-chained, Ed25519-signed receipt emitted by the gateway for every lifecycle transition (`grant_issued`, `grant_delegated`, `grant_revoked`) and every authorization decision (`action_decision`, both `allow` and `deny`).

| Field | Type | Normative requirement |
| --- | --- | --- |
| `schema_version` | `string` | MUST equal `"keel.receipt.v0.1"` |
| `receipt_id` | `uuid` | Unique UUIDv4 |
| `sequence` | `integer` | Strictly contiguous zero-indexed log sequence (`0, 1, 2, ...`) |
| `timestamp` | `date-time` | Gateway decision timestamp |
| `event_type` | `enum` | `action_decision`, `grant_issued`, `grant_delegated`, or `grant_revoked` |
| `decision` | `enum` | `allow`, `deny`, or `recorded` |
| `reason_code` | `string` | Normative reason code (Section 8) |
| `reason_detail` | `string` | Diagnostic detail string |
| `grant_id` | `uuid \| null` | Target grant ID if present |
| `parent_grant_id` | `uuid \| null` | Parent grant ID if applicable |
| `actor_id` | `string` | Requesting agent, issuer, or administrator ID |
| `verb` | `string \| null` | Requested action verb (non-null for `action_decision`) |
| `resource` | `string \| null` | Canonical resource target if applicable |
| `params_digest` | `hex64 \| null` | `sha256Hex(canonicalJson(params))` for `action_decision` |
| `approval_id` | `uuid \| null` | Consumed `approval_id` if an `ApprovalToken` was validated |
| `budget_reserved` | `ResourceAmount[]` | Sorted integer amounts reserved for this action |
| `budget_committed` | `ResourceAmount[]` | Sorted integer amounts committed upon settlement |
| `prev_receipt_hash` | `hex64` | `00...00` (64 zeros) at `sequence === 0`, else previous `receipt_hash` |
| `receipt_hash` | `hex64` | `sha256Hex(canonicalJson(record_without_receipt_hash_and_signature))` |
| `gateway_public_key` | `string` | Base64 DER SPKI Ed25519 public key of the emitting gateway |
| `signature` | `string` | Base64 Ed25519 signature over `keel:receipt:v0.1\n` + `receipt_hash` |

---

## 4. Delegation Attenuation Rules

A subject holding a grant `P` with a non-null `subject_public_key` MAY mint a child grant `C` with `C.parent_grant_id = P.grant_id`. Before accepting `C`, the gateway MUST verify all eight conditions atomically:

1. **Fresh identity:** `C.grant_id` MUST NOT already exist in the grant registry (preventing replacement or parent cycles).
2. **Active parent chain:** `P` MUST exist, pass signature verification up to a trusted root issuer, be within `[P.issued_at, P.expires_at]`, and MUST NOT be revoked directly or via any ancestor (`grant_revoked` / `ancestor_revoked`).
3. **Delegation key binding:** `P.subject_public_key` MUST be non-null, `C.issuer_public_key` MUST equal `P.subject_public_key`, and `C.signature` MUST verify under `C.issuer_public_key`.
4. **Verb subset:** Every `v` in `C.verbs` MUST exist in `P.verbs` (`delegation_verb_escalation`).
5. **Scope containment:** Every scope `s` in `C.resource_scopes` MUST be strictly contained inside at least one scope `p` in `P.resource_scopes` after canonicalization (`delegation_scope_escalation`). Traversal components (`..`, null bytes) MUST be rejected.
6. **Time attenuation:** `C.issued_at >= P.issued_at` and `C.expires_at <= P.expires_at` (`delegation_expiry_escalation`).
7. **Monotonic approval controls:** Every verb in `P.requires_approval_verbs` that also appears in `C.verbs` MUST appear in `C.requires_approval_verbs`. For every unit present in `P.approval_threshold`, `C.approval_threshold` MUST include that unit with `C.amount <= P.amount` (`delegation_approval_weakened`).
8. **Budget carving:** Every unit in `C.budget` MUST exist in `P`'s ledger account with `C.amount <= P.available[unit]` (`delegation_budget_escalation`). On success, the ledger atomically deducts `C.budget` from `P.available` and credits `C.available`.

If any single check fails, the gateway MUST reject `C` with zero state mutation and emit a `deny` receipt.

---

## 5. Atomic Budget Ledger Semantics

Every root grant tree maintains per-grant integer compartments `(available, reserved, committed)` across every governed unit `u`.

### Conservation Invariant

For every root grant tree `T` with initial budget `B_0(u)` and every unit `u`, the following MUST hold after every transition:

```text
sum_{g in T} (g.available[u] + g.reserved[u] + g.committed[u]) = B_0(u)
g.available[u] >= 0,   g.reserved[u] >= 0,   g.committed[u] >= 0
```

### State Transitions

1. **`initAccount(rootId, limits)`:** Creates root account with `available = limits`, `reserved = 0`, `committed = 0`. Fails if `rootId` exists or any unit is negative, non-integer, or fails `^[a-z][a-z0-9_]{0,63}$`. All resource maps MUST use null-prototype containers (`Object.create(null)`) with `Object.hasOwn` checks so prototype keys (`__proto__`, `constructor`, `toString`) cannot pollute arithmetic or threshold checks.
2. **`delegateBudget(parentId, childId, childLimits)`:** Validates all units first (all-or-nothing). Subtracts `childLimits[u]` from `parent.available[u]` and initializes `child.available[u] = childLimits[u]`. Rejects unknown units or insufficient available balance with zero mutation.
3. **`reserve(grantId, estimatedCost)`:** The gateway MUST compute mandatory **server-side minimum costs** per verb and payload (including `tool_calls: 1` and exact `bytes_written` prior to any file write) and take the element-wise maximum against caller estimates. Empty or zero-cost reservations (`{}`) MUST be rejected with `invalid_budget`. For each unit with `amount > 0`, verifies `amount <= available`, moves `amount` from `available` to `reserved`, records an `active` reservation identified by a fresh UUIDv4 `reservation_id`, and returns `reservation_id`. Fails with `insufficient_budget` if any unit lacks balance.
4. **`commit(reservationId, actualCost)`:** Requires reservation status `active`. Verifies `0 <= actualCost[u] <= reservedAmount[u]` for every unit. Moves `actualCost[u]` into `committed[u]`, refunds `reservedAmount[u] - actualCost[u]` back to `available[u]`, decrements `reserved[u]` by `reservedAmount[u]`, and transitions reservation status to `committed`. Completed side effects MUST NEVER be refunded on post-execution overruns or dropped `actualCost` units.
5. **`release(reservationId)`:** Requires reservation status `active`. Moves full `reservedAmount[u]` from `reserved[u]` back to `available[u]` and transitions status to `released`. Used strictly on pre-execution rejection or local failure before external side effects are forwarded.

### Concurrency and Durable State Persistence

Concurrent requests MUST serialize ledger mutations atomically (via single-threaded synchronous execution, database `SELECT ... FOR UPDATE`, or serializable transactions) so parallel subagents can never double-spend a shared balance.

Implementations MUST persist revocations, consumed approval nonces (`used_nonces`), rolling-window cumulative spend counters, session taint flags, and ledger balances atomically to durable storage (for example a crash-safe `stateFilePath` or transactional database) and reload that state on startup. Volatile RAM-only storage is non-conformant because a gateway restart would revive revoked grants, allow approval replay, clear taint, and reset budgets to 100%.

---

## 6. Authorization Lifecycle Approvals and Revocation

### 6.1 Ten-Step Decision Order

When an agent submits an `ActionRequest(grant_id, verb, resource, params, estimated_cost, approval)`, the gateway MUST evaluate checks in fail-closed order:

1. Verify `grant_id` is present and registered (`missing_grant`), `schema_version` and `ttl_ms > 0` are valid, delegation depth satisfies `parentDepth + 1 <= MAX_DELEGATION_DEPTH`, and signature and ancestor chain verify up to an explicitly configured trusted root issuer (`invalid_signature`, `untrusted_issuer`, `invalid_ancestor_chain`).
2. Verify current wall-clock time `now` satisfies `issued_at <= now <= expires_at` (`grant_not_yet_valid`, `grant_expired`).
3. Perform transitive revocation check across `grant_id` and all ancestors against durable revocation state (`grant_revoked`, `ancestor_revoked`).
4. Verify `verb` is in `grant.verbs` (`verb_not_allowed`), and enforce **irreversible session taint partitioning**: if the session has previously read any confidential resource scope, the gateway MUST permanently deny external-egress and public-write verbs for the remainder of that session.
5. Canonicalize `resource`:
   - **Filesystem paths:** Walk every path segment using `lstatSync` and `readlinkSync` (never trusting `existsSync`, which returns `false` on dangling symlinks), reject any existing or dangling symlink resolving outside `workspaceRoot` or targeting a sensitive file, block `..` and null bytes (`path_traversal_blocked`), open files with `O_NOFOLLOW`, enforce `MAX_READ_BYTES`, and block sensitive files (`.env*`, `.envrc`, `.npmrc`, `.netrc`, `.git/config`, `*.key`, `*.pem` -> `sensitive_file_blocked`).
   - **URLs:** Reject percent-encoded traversal or separator sequences (`%2e`, `%2f`, `%5c`, case-insensitive) and embedded `username`/`password` userinfo before origin/path prefix checks (`path_traversal_blocked` or `resource_out_of_scope`).
   - Verify canonical containment inside `grant.resource_scopes` (`resource_out_of_scope`).
6. Compute `params_digest = sha256Hex(canonicalJson(params))` inside a cycle-safe (`WeakSet`) wrapper that catches cyclic objects or non-finite numbers and emits a fail-closed `deny` receipt instead of crashing uncaught.
7. Compute mandatory **server-side minimum costs** for `(verb, params)` and check whether approval is required: `verb` is in `grant.requires_approval_verbs`, OR any unit in effective `estimated_cost` exceeds per-action `grant.approval_threshold[unit]`, OR the **rolling-window cumulative spend** (`window_spent[unit] + estimated_cost[unit]`) exceeds the cumulative approval threshold (blocking threshold-smurfing / salami attacks such as twenty `$24.99` actions under a `$25` per-action cap). If required, validate `approval` (Section 6.2).
8. Atomically `reserve(grant_id, effective_estimated_cost)` in the durable budget ledger (`insufficient_budget` / `invalid_budget`).
9. Durably record `approval.nonce` in `used_nonces` (if approval was required), durably mark session taint if reading a confidential scope, and execute the bound tool adapter passing canonicalized `resolved_resource`.
10. Settle ledger (`commit` on success or forwarded side effect, `release` only on pre-execution failure), update rolling cumulative counters, persist durable state atomically, and append a signed `EvidenceRecord`.

### 6.2 Parameter-Hash Binding and Approval Fatigue Controls

To prevent human approval fatigue (Gap 5), bounded reversible actions inside a grant's allowlist, per-action threshold, and rolling-window cumulative threshold run silently with zero popups. When an action crosses any approval boundary:

1. The gateway MUST render the approval prompt solely from its own parsed `(verb, resolved_resource, params, estimated_cost)` and reject opaque minified or binary blobs from single-click approval. Free-form rationales authored by the AI MUST NOT replace structured parameter rendering.
2. When verifying a presented `ApprovalToken`, the gateway MUST check:
   - Valid Ed25519 signature (`invalid_approval_signature`) under a trusted approver key (`untrusted_approver`) held outside the agent's OS user boundary.
   - `issued_at <= now <= expires_at` (`approval_expired`).
   - `approval.grant_id === req.grant_id`, `approval.verb === req.verb`, and `approval.resource === resolved_resource` (`approval_scope_mismatch`).
   - `approval.params_digest === computed_params_digest` (`approval_params_mismatch`). Any single-byte mutation in parameters invalidates the approval.
   - `approval.nonce` is not in the durably persisted `used_nonces` set (`approval_replayed`).
3. High-consequence deployments MAY require two distinct trusted approver signatures and a cooling-off delay before execution.

### 6.3 Transitive Revocation Semantics

Revocation is strictly monotonic: once a `grant_id` is added to the revocation set, it MUST NEVER be un-revoked. Checking revocation walks `parent_grant_id` pointers to the root (bounded by registry size under cycle-free topological insertion). Revoking any parent immediately blocks all child grants and prevents further delegation. Executing agents MUST have zero API or tool path to mint root grants or alter revocation state (`self_escalation_blocked`).

---

## 7. Hash-Chained Receipt Verification

Every `EvidenceRecord` chains cryptographically to its predecessor:

- Sequence `0` MUST set `prev_receipt_hash` to 64 ASCII `'0'` characters (`GENESIS_RECEIPT_HASH`).
- Sequence `k > 0` MUST set `prev_receipt_hash` equal to sequence `k - 1`'s `receipt_hash`.
- `receipt_hash = sha256Hex(canonicalJson(unsigned_payload))`, where `unsigned_payload` contains all fields except `receipt_hash` and `signature`.
- `signature = Ed25519Sign(gateway_private_key, "keel:receipt:v0.1\n" || receipt_hash)`.

### Offline Verification Algorithm

Given a non-empty JSONL receipt log and a REQUIRED pinned `expected_gateway_public_key` (`--public-key` MUST be supplied explicitly, forbidding trust-on-first-use of line 0), a verifier scans records `i = 0 .. N - 1` and MUST fail immediately if the log is empty or any of the following fail:

1. `record.schema_version === "keel.receipt.v0.1"`.
2. `record.sequence === i` (detects deletion, truncation prefix, or reordering).
3. `record.receipt_id` is unique across the log and `record.timestamp` is non-decreasing relative to record `i - 1`.
4. `record.prev_receipt_hash === expected_prev_hash` (`GENESIS_RECEIPT_HASH` for `i = 0`, previous `receipt_hash` for `i > 0`).
5. `record.gateway_public_key` matches the pinned `expected_gateway_public_key` across the entire chain.
6. Recomputed `sha256Hex(canonicalJson(unsigned_payload)) === record.receipt_hash`.
7. Ed25519 signature over `"keel:receipt:v0.1\n" || record.receipt_hash` verifies under `record.gateway_public_key`.

---

## 8. Normative Reason Codes and MCP Stdio Proxy Binding

### 8.1 Standard Reason Codes

Implementations MUST emit these canonical `snake_case` reason codes in decisions and receipts:

`ok`, `missing_grant`, `invalid_signature`, `untrusted_issuer`, `invalid_ancestor_chain`, `grant_not_yet_valid`, `grant_expired`, `grant_revoked`, `ancestor_revoked`, `verb_not_allowed`, `path_traversal_blocked`, `sensitive_file_blocked`, `resource_out_of_scope`, `insufficient_budget`, `invalid_budget`, `approval_required`, `invalid_approval_signature`, `untrusted_approver`, `approval_expired`, `approval_scope_mismatch`, `approval_params_mismatch`, `approval_replayed`, `delegation_verb_escalation`, `delegation_scope_escalation`, `delegation_expiry_escalation`, `delegation_budget_escalation`, `delegation_approval_weakened`, `self_escalation_blocked`, `unknown_tool`, `execution_error`.

### 8.2 MCP Stdio Proxy Binding

A Keel MCP proxy sits transparently between an MCP host/agent and a child MCP server communicating via newline-delimited JSON-RPC 2.0 over `stdin`/`stdout`:

```text
[MCP Host / Agent] <--- stdio JSON-RPC ---> [Keel Proxy] <--- stdio JSON-RPC ---> [Child MCP Server]
```

1. **Mandatory explicit trust roots and durable state:** Startup MUST require explicit operator-supplied `--root-key` and persistent `--gateway-key` configuration plus durable state persistence (`stateFilePath`). The proxy MUST NEVER self-trust `grant.issuer_public_key` embedded inside an untrusted grant file.
2. **Strict JSON-RPC framing (no batch arrays):** The proxy MUST reject any non-plain-object payload and any JSON-RPC 2.0 batch array (`[...]`) fail-closed before routing. In-flight request IDs MUST be keyed by typed identifier (`num:<id>` vs `str:<id>`) and duplicate in-flight IDs MUST be rejected.
3. **Strict MCP method allowlist and server-initiated blocking:** Blanket pass-through of non-`tools/call` methods is strictly forbidden:
   - **Gated execution methods:** The proxy MUST intercept and authorize `tools/call`, `resources/read`, and `prompts/get` through the full Section 6.1 lifecycle before forwarding any byte to the child process.
   - **Discovery allowlist and `tools/list` schema-digest pinning:** Only explicit lifecycle/discovery methods (`initialize`, `notifications/initialized`, `ping`, `tools/list`, `resources/list`, `prompts/list`) MAY pass through. Responses to `tools/list` MUST support cryptographic **schema-digest pinning** so compromised downstream servers cannot inject prompt payloads by mutating tool descriptions or parameter schemas.
   - **Unlisted methods and server-initiated calls blocked:** Any unlisted client method (including `resources/subscribe` unless explicitly allowlisted and gated) MUST fail closed. All server-initiated requests from the child MCP server (`sampling/*`, `elicitation/*`) MUST be blocked so a compromised tool server cannot hijack the host model loop.
4. **Explicit resource extraction and canonical `resolved_resource` forwarding:** For `tools/call`, the proxy maps `params.name` to a canonical Keel `verb` via an explicit operator tool policy map (failing closed with `unknown_tool` for unmapped tools), extracts target path or URI arguments via explicit per-tool schema keys (blocking argument aliasing such as `filepath`, `uri`, or `dest`), strips Keel envelope metadata (`_keel.approval` / `_keel_approval`), computes `params_digest` over canonicalized arguments, and **rewrites forwarded arguments to the canonicalized `resolved_resource`** before writing to the child process.
5. **Subprocess containment (`env` allowlist and `cwd`):** When spawning a child MCP server or local test runner, the proxy MUST pin `cwd` to `workspaceRoot` and pass only a minimal operator-defined `env` allowlist (defaulting to empty/minimal safe vars, never inheriting host `process.env` or `NODE_OPTIONS`).
6. **Fail-closed denial:** On `deny`, the proxy MUST NOT forward the JSON-RPC frame to the child MCP server. Instead, it writes a JSON-RPC 2.0 error response directly back to the host using reserved server error codes:
   - `-32001`: Grant missing, untrusted, invalid signature, expired, or revoked.
   - `-32002`: Verb not allowed, session taint egress block, path traversal, sensitive file, or resource out of scope.
   - `-32003`: Insufficient or invalid budget.
   - `-32004`: Approval required (per-action or rolling-window cumulative threshold), expired, mismatched, or replayed (error `data` includes `params_digest` so a human approver can inspect and sign an exact `ApprovalToken`).
   - `-32005`: Self-escalation, blocked MCP method/batch, schema-digest mismatch, or unknown tool blocked.
   Every error `data` object MUST include `reason_code`, `reason_detail`, and `receipt_id`.
7. **Honest settlement:** On `allow`, the proxy forwards the canonicalized frame, awaits the matching typed response ID from the child server, and commits server-computed minimum costs (including `tool_calls`) once a side-effecting call has been forwarded downstream. A remote tool returning `isError: true` MUST NOT earn a 100% budget refund after external execution was attempted. Only pre-forwarding transport failures release reservations.
8. **Upstream credential-broker enforcement:** A local stdio proxy cannot stop a developer or shell-capable agent from editing `mcp.json` to bypass the proxy directly. Production deployments MUST remove raw cloud, git, and API secrets from developer laptops, agent workspaces, and CI runners so only an **upstream credential broker and egress gateway** hold live tokens (causing any unproxied direct call to fail with HTTP 401), and MUST confine any shell execution to `S2`/`S3` microVMs with default-deny egress.

---

## 9. Formal Verification and Conformance Requirements

Six base invariants of this protocol are mechanized in pure Lean 4 (`code/proof/Keel/Ledger.lean` and `code/proof/Keel/Gateway.lean`, zero `sorry`, zero custom axioms):

| Protocol section | Mechanized Lean 4 theorem |
| --- | --- |
| Section 6.1 (No ambient authority) | `Keel.no_ambient_authority` |
| Section 4 (Strict attenuation) | `Keel.delegation_attenuation` |
| Section 5 (Budget conservation) | `Keel.ledger_step_conserves_budget` |
| Section 6.3 (Revocation monotonicity) | `Keel.revocation_monotonicity` |
| Section 6.2 (Parameter-hash binding and single-use nonce) | `Keel.parameter_hash_binding`, `Keel.parameter_hash_mismatch_denied`, `Keel.approval_nonce_single_use` |
| Section 6.3 and 7 (No self-escalation and append-only receipts) | `Keel.no_self_escalation`, `Keel.receipt_chain_append_only` |

An implementation claims conformance with Keel v0.1 only when it: (1) validates all inputs strictly against [`rule/schema/`](schema/), (2) passes every adversarial vector in [`rule/vectors/`](vectors/), (3) enforces atomic ledger conservation under concurrent load, and (4) passes differential conformance testing matching the Lean 4 reference kernel across allow, deny, attenuation, revocation, approval tamper, and replay traces.
