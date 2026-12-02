import { existsSync, mkdirSync, realpathSync } from 'node:fs'
import path from 'node:path'
import {
  digestParams,
  newUuidV4,
  signApprovalToken,
  signCapabilityGrant,
  verifyApprovalTokenSignature,
  verifyCapabilityGrantSignature,
} from './crypto.ts'
import {
  BudgetLedger,
  BudgetLedgerError,
  resourceArrayToMap,
  resourceMapToArray,
} from './ledger.ts'
import { ReceiptStore } from './receipts.ts'
import {
  APPROVAL_SCHEMA_VERSION,
  GRANT_SCHEMA_VERSION,
  type ActionExecutionResult,
  type ActionRequest,
  type ApprovalToken,
  type CapabilityGrant,
  type EvidenceRecord,
  type KeyPair,
  type ReasonCode,
  type ResourceMap,
  type ToolHandler,
  type UnsignedApprovalToken,
  type UnsignedCapabilityGrant,
} from './types.ts'

const MAX_DELEGATION_DEPTH = 16

const RESERVED_CONTROL_VERBS = new Set<string>([
  'mint_grant',
  'issue_grant',
  'delegate_grant',
  'revoke_grant',
  'unrevoke_grant',
  'clear_revocation',
  'modify_budget',
  'grant_budget',
  'add_trusted_key',
  'bypass_gateway',
])

export type GatewayOptions = {
  workspaceRoot: string
  gatewayKeyPair: KeyPair
  trustedRootPublicKeys: string[]
  trustedApproverPublicKeys?: string[]
  receiptLogPath?: string | null
  clock?: () => number
  tools?: Record<string, ToolHandler>
}

export type IssueRootGrantInput = {
  issuer_id: string
  issuer_public_key: string
  subject_id: string
  subject_public_key?: string | null
  verbs: string[]
  resource_scopes: string[]
  budget: ResourceMap
  requires_approval_verbs?: string[]
  approval_threshold?: ResourceMap
  ttl_ms: number
}

export type DelegateGrantInput = {
  subject_id: string
  subject_public_key?: string | null
  verbs: string[]
  resource_scopes: string[]
  budget: ResourceMap
  requires_approval_verbs?: string[]
  approval_threshold?: ResourceMap
  expires_at: string
}

export type DelegationResult = {
  ok: boolean
  reason_code: ReasonCode
  reason_detail: string
  grant?: CapabilityGrant
  receipt: EvidenceRecord
}

export type CreateApprovalInput = {
  grant_id: string
  verb: string
  resource: string
  params: Record<string, unknown>
  approver_id: string
  approver_public_key: string
  issued_at: string
  expires_at: string
}

export type PreparedAction = {
  allowed: boolean
  reason_code: ReasonCode
  reason_detail: string
  grant: CapabilityGrant | null
  resolved_resource: string | null
  canonical_resource: string | null
  params_digest: string
  approval_id: string | null
  reservation_id: string | null
  estimated_cost: ResourceMap
  receipt?: EvidenceRecord
}

function parseTimestamp(iso: string): number {
  const parsed = Date.parse(iso)
  if (!Number.isFinite(parsed)) {
    return Number.NaN
  }
  return parsed
}

function isUrlResource(value: string): boolean {
  return /^https?:\/\//i.test(value)
}

function canonicalizeUrl(raw: string): { origin: string; pathname: string; full: string } | null {
  try {
    const parsed = new URL(raw)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    const pathname = parsed.pathname || '/'
    return {
      origin: parsed.origin,
      pathname,
      full: `${parsed.origin}${pathname}`,
    }
  } catch {
    return null
  }
}

function isUrlInsideScope(scopeUrl: string, targetUrl: string): boolean {
  const scope = canonicalizeUrl(scopeUrl)
  const target = canonicalizeUrl(targetUrl)
  if (!scope || !target) {
    return false
  }
  if (scope.origin !== target.origin) {
    return false
  }
  if (scope.pathname === '/' || target.pathname === scope.pathname) {
    return true
  }
  const normalizedPrefix = scope.pathname.endsWith('/')
    ? scope.pathname
    : `${scope.pathname}/`
  return target.pathname.startsWith(normalizedPrefix)
}

function isPathInside(parentDir: string, candidate: string): boolean {
  const relative = path.relative(parentDir, candidate)
  if (relative === '') {
    return true
  }
  return !relative.startsWith('..') && !path.isAbsolute(relative)
}

function hasSensitiveEnvSegment(rawOrRelative: string): boolean {
  const segments = rawOrRelative.split(/[\\/]+/)
  for (const segment of segments) {
    if (/^\.env($|\.)/i.test(segment)) {
      return true
    }
  }
  return false
}

function resolveRealPathPreservingMissing(targetPath: string): string {
  const missingSegments: string[] = []
  let probe = targetPath

  while (!existsSync(probe)) {
    const parent = path.dirname(probe)
    if (parent === probe) {
      break
    }
    missingSegments.unshift(path.basename(probe))
    probe = parent
  }

  const realBase = existsSync(probe) ? realpathSync(probe) : probe
  return missingSegments.length > 0
    ? path.resolve(realBase, ...missingSegments)
    : realBase
}

function toPosixRelative(workspaceRoot: string, resolvedPath: string): string {
  const rel = path.relative(workspaceRoot, resolvedPath)
  if (rel === '') {
    return '.'
  }
  return rel.split(path.sep).join('/')
}

export function createSignedApprovalToken(
  input: CreateApprovalInput,
  approverPrivateKeyBase64: string,
): ApprovalToken {
  const unsigned: UnsignedApprovalToken = {
    schema_version: APPROVAL_SCHEMA_VERSION,
    approval_id: newUuidV4(),
    grant_id: input.grant_id,
    verb: input.verb,
    resource: input.resource,
    params_digest: digestParams(input.params),
    nonce: newUuidV4(),
    approver_id: input.approver_id,
    approver_public_key: input.approver_public_key,
    issued_at: input.issued_at,
    expires_at: input.expires_at,
  }
  return signApprovalToken(unsigned, approverPrivateKeyBase64)
}

export class KeelGateway {
  readonly workspaceRoot: string
  readonly ledger: BudgetLedger
  readonly receipts: ReceiptStore
  private trustedRootKeys: Set<string>
  private trustedApproverKeys: Set<string>
  private grants: Map<string, CapabilityGrant>
  private revokedGrants: Set<string>
  private usedApprovalNonces: Set<string>
  private tools: Map<string, ToolHandler>
  private clock: () => number

  constructor(options: GatewayOptions) {
    const resolvedRoot = path.resolve(options.workspaceRoot)
    mkdirSync(resolvedRoot, { recursive: true })
    this.workspaceRoot = realpathSync(resolvedRoot)
    this.ledger = new BudgetLedger()
    this.receipts = new ReceiptStore(
      options.gatewayKeyPair,
      options.receiptLogPath ?? null,
    )
    this.trustedRootKeys = new Set(options.trustedRootPublicKeys)
    this.trustedApproverKeys = new Set(options.trustedApproverPublicKeys ?? [])
    this.grants = new Map()
    this.revokedGrants = new Set()
    this.usedApprovalNonces = new Set()
    this.tools = new Map()
    this.clock = options.clock ?? (() => Date.now())

    if (options.tools) {
      for (const [verb, handler] of Object.entries(options.tools)) {
        this.registerTool(verb, handler)
      }
    }
  }

  nowIso(): string {
    return new Date(this.clock()).toISOString()
  }

  registerTool(verb: string, handler: ToolHandler): void {
    if (RESERVED_CONTROL_VERBS.has(verb)) {
      throw new Error(`Cannot register reserved control verb as tool: ${verb}`)
    }
    this.tools.set(verb, handler)
  }

  getGrant(grantId: string): CapabilityGrant | undefined {
    return this.grants.get(grantId)
  }

  isGrantRevoked(grantId: string): boolean {
    let cursor: string | null = grantId
    const visited = new Set<string>()
    while (cursor !== null) {
      if (this.revokedGrants.has(cursor)) {
        return true
      }
      if (visited.has(cursor)) {
        return true
      }
      visited.add(cursor)
      const grant = this.grants.get(cursor)
      cursor = grant ? grant.parent_grant_id : null
    }
    return false
  }

  private resolveWorkspaceResource(rawResource: string): {
    ok: boolean
    reason_code?: ReasonCode
    reason_detail?: string
    resolved?: string
    canonical?: string
    isUrl?: boolean
  } {
    if (typeof rawResource !== 'string' || rawResource.length === 0) {
      return {
        ok: false,
        reason_code: 'resource_out_of_scope',
        reason_detail: 'Resource identifier must be a non-empty string',
      }
    }

    if (rawResource.includes('\0')) {
      return {
        ok: false,
        reason_code: 'path_traversal_blocked',
        reason_detail: 'Null byte detected in resource path',
      }
    }

    if (isUrlResource(rawResource)) {
      const parsed = canonicalizeUrl(rawResource)
      if (!parsed) {
        return {
          ok: false,
          reason_code: 'resource_out_of_scope',
          reason_detail: `Malformed URL resource: ${rawResource}`,
        }
      }
      return {
        ok: true,
        resolved: parsed.full,
        canonical: parsed.full,
        isUrl: true,
      }
    }

    if (hasSensitiveEnvSegment(rawResource)) {
      return {
        ok: false,
        reason_code: 'sensitive_file_blocked',
        reason_detail: `Access to sensitive .env file is permanently blocked: ${rawResource}`,
      }
    }

    const lexicalTarget = path.resolve(this.workspaceRoot, rawResource)
    if (!isPathInside(this.workspaceRoot, lexicalTarget)) {
      return {
        ok: false,
        reason_code: 'path_traversal_blocked',
        reason_detail: `Path escapes workspace root: ${rawResource}`,
      }
    }

    const realTarget = resolveRealPathPreservingMissing(lexicalTarget)
    if (!isPathInside(this.workspaceRoot, realTarget)) {
      return {
        ok: false,
        reason_code: 'path_traversal_blocked',
        reason_detail: `Resolved path escapes workspace root via symlink: ${rawResource}`,
      }
    }

    const canonical = toPosixRelative(this.workspaceRoot, realTarget)
    if (hasSensitiveEnvSegment(canonical)) {
      return {
        ok: false,
        reason_code: 'sensitive_file_blocked',
        reason_detail: `Resolved path targets sensitive .env file: ${canonical}`,
      }
    }

    return {
      ok: true,
      resolved: realTarget,
      canonical,
      isUrl: false,
    }
  }

  private resourceMatchesScopes(
    resolvedTarget: string,
    isUrl: boolean,
    scopes: string[],
  ): boolean {
    for (const scope of scopes) {
      if (isUrl) {
        if (isUrlResource(scope) && isUrlInsideScope(scope, resolvedTarget)) {
          return true
        }
      } else {
        if (isUrlResource(scope)) {
          continue
        }
        const resolvedScope = this.resolveWorkspaceResource(scope)
        if (
          resolvedScope.ok &&
          !resolvedScope.isUrl &&
          resolvedScope.resolved &&
          isPathInside(resolvedScope.resolved, resolvedTarget)
        ) {
          return true
        }
      }
    }
    return false
  }

  private validateScopeList(scopes: string[]): {
    ok: boolean
    reason_code?: ReasonCode
    reason_detail?: string
    canonicalScopes?: string[]
  } {
    const canonicalScopes: string[] = []
    for (const scope of scopes) {
      const check = this.resolveWorkspaceResource(scope)
      if (!check.ok || !check.canonical) {
        return {
          ok: false,
          reason_code: check.reason_code ?? 'resource_out_of_scope',
          reason_detail: check.reason_detail ?? `Invalid scope: ${scope}`,
        }
      }
      canonicalScopes.push(check.canonical)
    }
    return { ok: true, canonicalScopes: Array.from(new Set(canonicalScopes)).sort() }
  }

  private validateAttenuation(
    parent: CapabilityGrant,
    child: CapabilityGrant,
  ): { ok: boolean; reason_code?: ReasonCode; reason_detail?: string } {
    const parentVerbs = new Set(parent.verbs)
    for (const verb of child.verbs) {
      if (!parentVerbs.has(verb)) {
        return {
          ok: false,
          reason_code: 'delegation_verb_escalation',
          reason_detail: `Child verb '${verb}' is not permitted by parent grant ${parent.grant_id}`,
        }
      }
    }

    for (const childScope of child.resource_scopes) {
      const resolvedChild = this.resolveWorkspaceResource(childScope)
      if (!resolvedChild.ok || !resolvedChild.resolved) {
        return {
          ok: false,
          reason_code:
            resolvedChild.reason_code === 'path_traversal_blocked' ||
            resolvedChild.reason_code === 'sensitive_file_blocked'
              ? resolvedChild.reason_code
              : 'delegation_scope_escalation',
          reason_detail:
            resolvedChild.reason_detail ?? `Invalid child scope: ${childScope}`,
        }
      }
      if (
        !this.resourceMatchesScopes(
          resolvedChild.resolved,
          Boolean(resolvedChild.isUrl),
          parent.resource_scopes,
        )
      ) {
        return {
          ok: false,
          reason_code: 'delegation_scope_escalation',
          reason_detail: `Child scope '${childScope}' exceeds parent grant resource scopes`,
        }
      }
    }

    const parentIssued = parseTimestamp(parent.issued_at)
    const parentExpires = parseTimestamp(parent.expires_at)
    const childIssued = parseTimestamp(child.issued_at)
    const childExpires = parseTimestamp(child.expires_at)
    if (
      !Number.isFinite(childIssued) ||
      !Number.isFinite(childExpires) ||
      childExpires < childIssued ||
      childIssued < parentIssued ||
      childExpires > parentExpires
    ) {
      return {
        ok: false,
        reason_code: 'delegation_expiry_escalation',
        reason_detail: `Child validity window [${child.issued_at}, ${child.expires_at}] exceeds parent window [${parent.issued_at}, ${parent.expires_at}]`,
      }
    }

    const childApprovalVerbs = new Set(child.requires_approval_verbs)
    for (const verb of parent.requires_approval_verbs) {
      if (child.verbs.includes(verb) && !childApprovalVerbs.has(verb)) {
        return {
          ok: false,
          reason_code: 'delegation_approval_weakened',
          reason_detail: `Child dropped approval requirement for verb '${verb}'`,
        }
      }
    }

    const parentThresholds = resourceArrayToMap(parent.approval_threshold)
    const childThresholds = resourceArrayToMap(child.approval_threshold)
    for (const [unit, parentLimit] of Object.entries(parentThresholds)) {
      const childLimit = childThresholds[unit]
      if (childLimit === undefined || childLimit > parentLimit) {
        return {
          ok: false,
          reason_code: 'delegation_approval_weakened',
          reason_detail: `Child weakened approval threshold for unit '${unit}'`,
        }
      }
    }

    return { ok: true }
  }

  private verifyGrantChain(grantId: string): {
    ok: boolean
    reason_code?: ReasonCode
    reason_detail?: string
    grant?: CapabilityGrant
  } {
    const leaf = this.grants.get(grantId)
    if (!leaf) {
      return {
        ok: false,
        reason_code: 'missing_grant',
        reason_detail: `Unknown capability grant: ${grantId}`,
      }
    }

    const now = this.clock()
    const visited = new Set<string>()
    let current: CapabilityGrant | undefined = leaf
    let depth = 0

    while (current) {
      if (visited.has(current.grant_id) || depth > MAX_DELEGATION_DEPTH) {
        return {
          ok: false,
          reason_code: 'invalid_ancestor_chain',
          reason_detail: 'Grant ancestor chain contains a cycle or exceeds maximum depth',
        }
      }
      visited.add(current.grant_id)

      if (this.revokedGrants.has(current.grant_id)) {
        const isSelf = current.grant_id === leaf.grant_id
        return {
          ok: false,
          reason_code: isSelf ? 'grant_revoked' : 'ancestor_revoked',
          reason_detail: isSelf
            ? `Grant ${current.grant_id} has been revoked`
            : `Ancestor grant ${current.grant_id} has been revoked`,
        }
      }

      if (current.schema_version !== GRANT_SCHEMA_VERSION) {
        return {
          ok: false,
          reason_code: 'invalid_signature',
          reason_detail: `Unsupported grant schema version: ${String(current.schema_version)}`,
        }
      }

      if (!verifyCapabilityGrantSignature(current)) {
        return {
          ok: false,
          reason_code: 'invalid_signature',
          reason_detail: `Invalid Ed25519 signature on grant ${current.grant_id}`,
        }
      }

      const issuedMs = parseTimestamp(current.issued_at)
      const expiresMs = parseTimestamp(current.expires_at)
      if (!Number.isFinite(issuedMs) || !Number.isFinite(expiresMs)) {
        return {
          ok: false,
          reason_code: 'grant_expired',
          reason_detail: `Invalid timestamp on grant ${current.grant_id}`,
        }
      }
      if (now < issuedMs) {
        return {
          ok: false,
          reason_code: 'grant_not_yet_valid',
          reason_detail: `Grant ${current.grant_id} is not valid until ${current.issued_at}`,
        }
      }
      if (now > expiresMs) {
        return {
          ok: false,
          reason_code: 'grant_expired',
          reason_detail: `Grant ${current.grant_id} expired at ${current.expires_at}`,
        }
      }

      if (current.parent_grant_id === null) {
        if (!this.trustedRootKeys.has(current.issuer_public_key)) {
          return {
            ok: false,
            reason_code: 'untrusted_issuer',
            reason_detail: `Root grant ${current.grant_id} issuer key is not trusted`,
          }
        }
        break
      }

      const parent = this.grants.get(current.parent_grant_id)
      if (!parent) {
        return {
          ok: false,
          reason_code: 'invalid_ancestor_chain',
          reason_detail: `Parent grant ${current.parent_grant_id} not found`,
        }
      }

      const issuerMatchesParent =
        (parent.subject_public_key !== null &&
          current.issuer_public_key === parent.subject_public_key) ||
        this.trustedRootKeys.has(current.issuer_public_key)
      if (!issuerMatchesParent) {
        return {
          ok: false,
          reason_code: 'untrusted_issuer',
          reason_detail: `Child grant ${current.grant_id} not signed by parent subject key or trusted root key`,
        }
      }

      const atten = this.validateAttenuation(parent, current)
      if (!atten.ok) {
        return {
          ok: false,
          reason_code: atten.reason_code ?? 'invalid_ancestor_chain',
          reason_detail: atten.reason_detail ?? 'Child grant fails attenuation check',
        }
      }

      current = parent
      depth += 1
    }

    return { ok: true, grant: leaf }
  }

  /**
   * Issues and registers a signed root capability grant.
   */
  issueRootGrant(
    input: IssueRootGrantInput,
    rootPrivateKeyBase64: string,
  ): { grant: CapabilityGrant; receipt: EvidenceRecord } {
    if (!this.trustedRootKeys.has(input.issuer_public_key)) {
      throw new Error('Root grant issuer_public_key is not in trustedRootPublicKeys')
    }
    const scopeCheck = this.validateScopeList(input.resource_scopes)
    if (!scopeCheck.ok || !scopeCheck.canonicalScopes) {
      throw new Error(scopeCheck.reason_detail ?? 'Invalid root grant scopes')
    }
    for (const verb of input.verbs) {
      if (RESERVED_CONTROL_VERBS.has(verb)) {
        throw new Error(`Cannot grant reserved control verb: ${verb}`)
      }
    }

    const nowMs = this.clock()
    const issuedAt = new Date(nowMs).toISOString()
    const expiresAt = new Date(nowMs + input.ttl_ms).toISOString()

    const unsigned: UnsignedCapabilityGrant = {
      schema_version: GRANT_SCHEMA_VERSION,
      grant_id: newUuidV4(),
      parent_grant_id: null,
      issuer_id: input.issuer_id,
      issuer_public_key: input.issuer_public_key,
      subject_id: input.subject_id,
      subject_public_key: input.subject_public_key ?? null,
      verbs: Array.from(new Set(input.verbs)).sort(),
      resource_scopes: scopeCheck.canonicalScopes,
      budget: resourceMapToArray(input.budget),
      requires_approval_verbs: Array.from(
        new Set(input.requires_approval_verbs ?? []),
      ).sort(),
      approval_threshold: resourceMapToArray(input.approval_threshold ?? {}),
      issued_at: issuedAt,
      expires_at: expiresAt,
    }

    const grant = signCapabilityGrant(unsigned, rootPrivateKeyBase64)
    if (!verifyCapabilityGrantSignature(grant)) {
      throw new Error('Root private key does not match issuer_public_key')
    }

    this.grants.set(grant.grant_id, grant)
    this.ledger.initAccount(grant.grant_id, resourceArrayToMap(grant.budget))

    const receipt = this.receipts.append({
      timestamp: issuedAt,
      event_type: 'grant_issued',
      decision: 'recorded',
      reason_code: 'ok',
      reason_detail: `Issued root grant for subject ${grant.subject_id}`,
      grant_id: grant.grant_id,
      parent_grant_id: null,
      actor_id: grant.issuer_id,
      verb: null,
      resource: grant.resource_scopes.join(','),
      params_digest: null,
      approval_id: null,
      budget_reserved: [],
      budget_committed: [],
    })

    return { grant, receipt }
  }

  /**
   * Registers an externally signed CapabilityGrant (for example loaded from disk in MCP mode).
   * Validates signature, issuer trust, scopes, attenuation, and budget before accepting.
   */
  registerGrant(grant: CapabilityGrant): {
    ok: boolean
    reason_code: ReasonCode
    reason_detail: string
    receipt: EvidenceRecord
  } {
    const deny = (code: ReasonCode, detail: string) => {
      const receipt = this.receipts.append({
        timestamp: this.nowIso(),
        event_type:
          grant.parent_grant_id === null ? 'grant_issued' : 'grant_delegated',
        decision: 'deny',
        reason_code: code,
        reason_detail: detail,
        grant_id: grant.grant_id ?? null,
        parent_grant_id: grant.parent_grant_id ?? null,
        actor_id: grant.issuer_id ?? 'unknown',
        verb: null,
        resource: null,
        params_digest: null,
        approval_id: null,
        budget_reserved: [],
        budget_committed: [],
      })
      return { ok: false, reason_code: code, reason_detail: detail, receipt }
    }

    if (!verifyCapabilityGrantSignature(grant)) {
      return deny(
        'invalid_signature',
        `Signature verification failed for grant ${grant.grant_id}`,
      )
    }

    for (const verb of grant.verbs) {
      if (RESERVED_CONTROL_VERBS.has(verb)) {
        return deny(
          'self_escalation_blocked',
          `Grant attempts to include reserved control verb '${verb}'`,
        )
      }
    }

    const scopeCheck = this.validateScopeList(grant.resource_scopes)
    if (!scopeCheck.ok) {
      return deny(
        scopeCheck.reason_code ?? 'resource_out_of_scope',
        scopeCheck.reason_detail ?? 'Invalid grant scopes',
      )
    }

    let budgetMap: ResourceMap
    try {
      budgetMap = resourceArrayToMap(grant.budget)
    } catch (error) {
      return deny('invalid_budget', String(error))
    }

    if (grant.parent_grant_id === null) {
      if (!this.trustedRootKeys.has(grant.issuer_public_key)) {
        return deny(
          'untrusted_issuer',
          'Root grant issuer public key is not trusted',
        )
      }
      this.grants.set(grant.grant_id, grant)
      this.ledger.initAccount(grant.grant_id, budgetMap)
    } else {
      const parentCheck = this.verifyGrantChain(grant.parent_grant_id)
      if (!parentCheck.ok || !parentCheck.grant) {
        return deny(
          parentCheck.reason_code ?? 'invalid_ancestor_chain',
          parentCheck.reason_detail ?? 'Parent grant verification failed',
        )
      }
      const parent = parentCheck.grant
      const issuerAllowed =
        (parent.subject_public_key !== null &&
          grant.issuer_public_key === parent.subject_public_key) ||
        this.trustedRootKeys.has(grant.issuer_public_key)
      if (!issuerAllowed) {
        return deny(
          'untrusted_issuer',
          'Child grant not signed by parent subject key or trusted root key',
        )
      }
      const atten = this.validateAttenuation(parent, grant)
      if (!atten.ok) {
        return deny(
          atten.reason_code ?? 'delegation_scope_escalation',
          atten.reason_detail ?? 'Child grant fails attenuation',
        )
      }
      try {
        this.ledger.delegateBudget(parent.grant_id, grant.grant_id, budgetMap)
      } catch (error) {
        const code =
          error instanceof BudgetLedgerError
            ? (error.code as ReasonCode)
            : 'delegation_budget_escalation'
        return deny(code, error instanceof Error ? error.message : String(error))
      }
      this.grants.set(grant.grant_id, grant)
    }

    const receipt = this.receipts.append({
      timestamp: this.nowIso(),
      event_type:
        grant.parent_grant_id === null ? 'grant_issued' : 'grant_delegated',
      decision: 'recorded',
      reason_code: 'ok',
      reason_detail: `Registered grant ${grant.grant_id} for subject ${grant.subject_id}`,
      grant_id: grant.grant_id,
      parent_grant_id: grant.parent_grant_id,
      actor_id: grant.issuer_id,
      verb: null,
      resource: grant.resource_scopes.join(','),
      params_digest: null,
      approval_id: null,
      budget_reserved: [],
      budget_committed: [],
    })

    return {
      ok: true,
      reason_code: 'ok',
      reason_detail: 'Grant registered',
      receipt,
    }
  }

  /**
   * Creates an attenuated child grant carved out of an existing active parent grant.
   */
  delegateGrant(
    parentGrantId: string,
    input: DelegateGrantInput,
    issuerPrivateKeyBase64: string,
    issuerPublicKeyBase64?: string,
  ): DelegationResult {
    const deny = (code: ReasonCode, detail: string): DelegationResult => {
      const receipt = this.receipts.append({
        timestamp: this.nowIso(),
        event_type: 'grant_delegated',
        decision: 'deny',
        reason_code: code,
        reason_detail: detail,
        grant_id: null,
        parent_grant_id: parentGrantId,
        actor_id: input.subject_id,
        verb: null,
        resource: input.resource_scopes.join(','),
        params_digest: null,
        approval_id: null,
        budget_reserved: [],
        budget_committed: [],
      })
      return { ok: false, reason_code: code, reason_detail: detail, receipt }
    }

    const parentCheck = this.verifyGrantChain(parentGrantId)
    if (!parentCheck.ok || !parentCheck.grant) {
      return deny(
        parentCheck.reason_code ?? 'missing_grant',
        parentCheck.reason_detail ?? 'Parent grant invalid',
      )
    }
    const parent = parentCheck.grant

    const resolvedIssuerPubKey =
      issuerPublicKeyBase64 ?? parent.subject_public_key ?? parent.issuer_public_key
    const issuerAllowed =
      (parent.subject_public_key !== null &&
        resolvedIssuerPubKey === parent.subject_public_key) ||
      this.trustedRootKeys.has(resolvedIssuerPubKey)
    if (!issuerAllowed) {
      return deny(
        'untrusted_issuer',
        'Delegation signer public key is neither parent subject key nor trusted root key',
      )
    }

    for (const verb of input.verbs) {
      if (RESERVED_CONTROL_VERBS.has(verb)) {
        return deny(
          'self_escalation_blocked',
          `Cannot delegate reserved control verb '${verb}'`,
        )
      }
    }

    const scopeCheck = this.validateScopeList(input.resource_scopes)
    if (!scopeCheck.ok || !scopeCheck.canonicalScopes) {
      return deny(
        scopeCheck.reason_code ?? 'delegation_scope_escalation',
        scopeCheck.reason_detail ?? 'Invalid child scopes',
      )
    }

    let childBudgetArray
    try {
      childBudgetArray = resourceMapToArray(input.budget)
    } catch (error) {
      return deny('invalid_budget', String(error))
    }

    const inheritedApprovalVerbs = parent.requires_approval_verbs.filter(v =>
      input.verbs.includes(v),
    )
    const childApprovalVerbs = Array.from(
      new Set([
        ...(input.requires_approval_verbs ?? inheritedApprovalVerbs),
      ]),
    ).sort()

    const defaultThresholds =
      input.approval_threshold ?? resourceArrayToMap(parent.approval_threshold)

    const unsignedChild: UnsignedCapabilityGrant = {
      schema_version: GRANT_SCHEMA_VERSION,
      grant_id: newUuidV4(),
      parent_grant_id: parent.grant_id,
      issuer_id: parent.subject_id,
      issuer_public_key: resolvedIssuerPubKey,
      subject_id: input.subject_id,
      subject_public_key: input.subject_public_key ?? null,
      verbs: Array.from(new Set(input.verbs)).sort(),
      resource_scopes: scopeCheck.canonicalScopes,
      budget: childBudgetArray,
      requires_approval_verbs: childApprovalVerbs,
      approval_threshold: resourceMapToArray(defaultThresholds),
      issued_at: this.nowIso(),
      expires_at: input.expires_at,
    }

    const signedChild = signCapabilityGrant(unsignedChild, issuerPrivateKeyBase64)
    if (!verifyCapabilityGrantSignature(signedChild)) {
      return deny(
        'invalid_signature',
        'Delegation signing key does not match issuer public key',
      )
    }

    const atten = this.validateAttenuation(parent, signedChild)
    if (!atten.ok) {
      return deny(
        atten.reason_code ?? 'delegation_scope_escalation',
        atten.reason_detail ?? 'Attenuation failed',
      )
    }

    try {
      this.ledger.delegateBudget(
        parent.grant_id,
        signedChild.grant_id,
        input.budget,
      )
    } catch (error) {
      const code =
        error instanceof BudgetLedgerError
          ? (error.code as ReasonCode)
          : 'delegation_budget_escalation'
      return deny(code, error instanceof Error ? error.message : String(error))
    }

    this.grants.set(signedChild.grant_id, signedChild)

    const receipt = this.receipts.append({
      timestamp: this.nowIso(),
      event_type: 'grant_delegated',
      decision: 'recorded',
      reason_code: 'ok',
      reason_detail: `Delegated attenuated child grant ${signedChild.grant_id} from ${parent.grant_id}`,
      grant_id: signedChild.grant_id,
      parent_grant_id: parent.grant_id,
      actor_id: parent.subject_id,
      verb: null,
      resource: signedChild.resource_scopes.join(','),
      params_digest: null,
      approval_id: null,
      budget_reserved: [],
      budget_committed: [],
    })

    return {
      ok: true,
      reason_code: 'ok',
      reason_detail: 'Child grant delegated',
      grant: signedChild,
      receipt,
    }
  }

  /**
   * Monotonically revokes a grant and transitively invalidates all of its descendants.
   */
  revokeGrant(
    grantId: string,
    actorId: string,
    reason = 'revoked_by_operator',
  ): EvidenceRecord {
    this.revokedGrants.add(grantId)
    const grant = this.grants.get(grantId)
    return this.receipts.append({
      timestamp: this.nowIso(),
      event_type: 'grant_revoked',
      decision: 'recorded',
      reason_code: 'grant_revoked',
      reason_detail: `Revoked grant ${grantId}: ${reason}`,
      grant_id: grantId,
      parent_grant_id: grant?.parent_grant_id ?? null,
      actor_id: actorId,
      verb: null,
      resource: null,
      params_digest: null,
      approval_id: null,
      budget_reserved: [],
      budget_committed: [],
    })
  }

  private requiresApproval(
    grant: CapabilityGrant,
    verb: string,
    estimatedCost: ResourceMap,
  ): boolean {
    if (grant.requires_approval_verbs.includes(verb)) {
      return true
    }
    const thresholds = resourceArrayToMap(grant.approval_threshold)
    for (const [unit, threshold] of Object.entries(thresholds)) {
      const cost = estimatedCost[unit] ?? 0
      if (cost > threshold) {
        return true
      }
    }
    return false
  }

  private verifyApprovalToken(
    grant: CapabilityGrant,
    verb: string,
    canonicalResource: string,
    paramsDigest: string,
    token: ApprovalToken | null | undefined,
  ): { ok: boolean; reason_code?: ReasonCode; reason_detail?: string } {
    if (!token) {
      return {
        ok: false,
        reason_code: 'approval_required',
        reason_detail: `Action '${verb}' requires a signed parameter-bound human ApprovalToken`,
      }
    }

    if (token.schema_version !== APPROVAL_SCHEMA_VERSION) {
      return {
        ok: false,
        reason_code: 'invalid_approval_signature',
        reason_detail: 'Unsupported approval token schema version',
      }
    }

    if (!this.trustedApproverKeys.has(token.approver_public_key)) {
      return {
        ok: false,
        reason_code: 'untrusted_approver',
        reason_detail: 'Approval token signer public key is not trusted',
      }
    }

    if (!verifyApprovalTokenSignature(token)) {
      return {
        ok: false,
        reason_code: 'invalid_approval_signature',
        reason_detail: 'Approval token Ed25519 signature verification failed',
      }
    }

    const now = this.clock()
    const issuedMs = parseTimestamp(token.issued_at)
    const expiresMs = parseTimestamp(token.expires_at)
    if (
      !Number.isFinite(issuedMs) ||
      !Number.isFinite(expiresMs) ||
      now < issuedMs ||
      now > expiresMs
    ) {
      return {
        ok: false,
        reason_code: 'approval_expired',
        reason_detail: `Approval token ${token.approval_id} is outside validity window`,
      }
    }

    if (this.usedApprovalNonces.has(token.nonce)) {
      return {
        ok: false,
        reason_code: 'approval_replayed',
        reason_detail: `Approval nonce ${token.nonce} has already been consumed`,
      }
    }

    const tokenResourceCheck = this.resolveWorkspaceResource(token.resource)
    const canonicalTokenResource = tokenResourceCheck.ok
      ? tokenResourceCheck.canonical
      : token.resource

    if (
      token.grant_id !== grant.grant_id ||
      token.verb !== verb ||
      canonicalTokenResource !== canonicalResource
    ) {
      return {
        ok: false,
        reason_code: 'approval_scope_mismatch',
        reason_detail: `Approval token bound to (${token.grant_id}, ${token.verb}, ${String(canonicalTokenResource)}) does not match (${grant.grant_id}, ${verb}, ${canonicalResource})`,
      }
    }

    if (token.params_digest !== paramsDigest) {
      return {
        ok: false,
        reason_code: 'approval_params_mismatch',
        reason_detail: `Approval params_digest mismatch: expected ${paramsDigest}, token signed ${token.params_digest}`,
      }
    }

    return { ok: true }
  }

  /**
   * Enforces all 6 Keel invariants synchronously and reserves atomic budget.
   * On denial, immediately appends and returns a signed deny receipt.
   * On allow, holds a budget reservation and consumes any approval nonce;
   * caller must finalize via commitPreparedAction or releasePreparedAction.
   */
  authorizeAndReserve(request: ActionRequest): PreparedAction {
    const paramsDigest = digestParams(request.params ?? {})
    const estimatedCost: ResourceMap = request.estimated_cost ?? {
      tool_calls: 1,
    }

    const fail = (
      code: ReasonCode,
      detail: string,
      grant: CapabilityGrant | null,
      canonicalResource: string | null,
    ): PreparedAction => {
      const receipt = this.receipts.append({
        timestamp: this.nowIso(),
        event_type: 'action_decision',
        decision: 'deny',
        reason_code: code,
        reason_detail: detail,
        grant_id: request.grant_id ?? null,
        parent_grant_id: grant?.parent_grant_id ?? null,
        actor_id: grant?.subject_id ?? 'anonymous',
        verb: request.verb,
        resource: canonicalResource ?? request.resource,
        params_digest: paramsDigest,
        approval_id: request.approval?.approval_id ?? null,
        budget_reserved: [],
        budget_committed: [],
      })
      return {
        allowed: false,
        reason_code: code,
        reason_detail: detail,
        grant,
        resolved_resource: null,
        canonical_resource: canonicalResource,
        params_digest: paramsDigest,
        approval_id: request.approval?.approval_id ?? null,
        reservation_id: null,
        estimated_cost: estimatedCost,
        receipt,
      }
    }

    // Invariant 6: No self-escalation via tool execution.
    if (RESERVED_CONTROL_VERBS.has(request.verb)) {
      const knownGrant = request.grant_id
        ? (this.grants.get(request.grant_id) ?? null)
        : null
      return fail(
        'self_escalation_blocked',
        `Reserved control verb '${request.verb}' cannot be invoked as an agent action`,
        knownGrant,
        null,
      )
    }

    // Invariant 1 & 4: No ambient authority, valid signature, unexpired, unrevoked chain.
    if (!request.grant_id) {
      return fail(
        'missing_grant',
        'No capability grant provided (ambient authority is denied)',
        null,
        null,
      )
    }

    const chainCheck = this.verifyGrantChain(request.grant_id)
    if (!chainCheck.ok || !chainCheck.grant) {
      const knownGrant = this.grants.get(request.grant_id) ?? null
      return fail(
        chainCheck.reason_code ?? 'missing_grant',
        chainCheck.reason_detail ?? 'Grant verification failed',
        knownGrant,
        null,
      )
    }
    const grant = chainCheck.grant

    // Exact verb check.
    if (!grant.verbs.includes(request.verb)) {
      return fail(
        'verb_not_allowed',
        `Verb '${request.verb}' is not permitted by grant ${grant.grant_id}`,
        grant,
        null,
      )
    }

    // Invariant 2: Canonical path/resource resolution + traversal & .env protection + scope match.
    const resourceCheck = this.resolveWorkspaceResource(request.resource)
    if (!resourceCheck.ok || !resourceCheck.resolved || !resourceCheck.canonical) {
      return fail(
        resourceCheck.reason_code ?? 'resource_out_of_scope',
        resourceCheck.reason_detail ?? 'Resource resolution failed',
        grant,
        null,
      )
    }

    if (
      !this.resourceMatchesScopes(
        resourceCheck.resolved,
        Boolean(resourceCheck.isUrl),
        grant.resource_scopes,
      )
    ) {
      return fail(
        'resource_out_of_scope',
        `Resource '${resourceCheck.canonical}' is outside grant scopes [${grant.resource_scopes.join(', ')}]`,
        grant,
        resourceCheck.canonical,
      )
    }

    // Invariant 5: Parameter-hash-bound external human approval.
    const needsApproval = this.requiresApproval(
      grant,
      request.verb,
      estimatedCost,
    )
    if (needsApproval) {
      const approvalCheck = this.verifyApprovalToken(
        grant,
        request.verb,
        resourceCheck.canonical,
        paramsDigest,
        request.approval,
      )
      if (!approvalCheck.ok) {
        return fail(
          approvalCheck.reason_code ?? 'approval_required',
          approvalCheck.reason_detail ?? 'Approval verification failed',
          grant,
          resourceCheck.canonical,
        )
      }
    }

    // Invariant 3: Atomic all-or-nothing budget reservation.
    let reservationId: string
    try {
      reservationId = this.ledger.reserve(grant.grant_id, estimatedCost)
    } catch (error) {
      const code =
        error instanceof BudgetLedgerError
          ? (error.code as ReasonCode)
          : 'insufficient_budget'
      return fail(
        code,
        error instanceof Error ? error.message : String(error),
        grant,
        resourceCheck.canonical,
      )
    }

    // Consume single-use approval nonce synchronously once budget is reserved.
    if (needsApproval && request.approval) {
      this.usedApprovalNonces.add(request.approval.nonce)
    }

    return {
      allowed: true,
      reason_code: 'ok',
      reason_detail: 'Authorized and budget reserved',
      grant,
      resolved_resource: resourceCheck.resolved,
      canonical_resource: resourceCheck.canonical,
      params_digest: paramsDigest,
      approval_id: needsApproval ? (request.approval?.approval_id ?? null) : null,
      reservation_id: reservationId,
      estimated_cost: estimatedCost,
    }
  }

  commitPreparedAction(
    prepared: PreparedAction,
    verb: string,
    actualCost?: ResourceMap,
  ): EvidenceRecord {
    if (!prepared.allowed || !prepared.reservation_id || !prepared.grant) {
      throw new Error('Cannot commit a denied or unreserved action')
    }
    const resolvedActual: ResourceMap = {}
    for (const [unit, reservedAmt] of Object.entries(prepared.estimated_cost)) {
      resolvedActual[unit] =
        actualCost && actualCost[unit] !== undefined
          ? actualCost[unit]
          : reservedAmt
    }
    const committed = this.ledger.commit(prepared.reservation_id, resolvedActual)
    return this.receipts.append({
      timestamp: this.nowIso(),
      event_type: 'action_decision',
      decision: 'allow',
      reason_code: 'ok',
      reason_detail: `Executed '${verb}' within capability bounds`,
      grant_id: prepared.grant.grant_id,
      parent_grant_id: prepared.grant.parent_grant_id,
      actor_id: prepared.grant.subject_id,
      verb,
      resource: prepared.canonical_resource,
      params_digest: prepared.params_digest,
      approval_id: prepared.approval_id,
      budget_reserved: resourceMapToArray(prepared.estimated_cost),
      budget_committed: resourceMapToArray(committed),
    })
  }

  releasePreparedAction(
    prepared: PreparedAction,
    verb: string,
    reasonCode: ReasonCode,
    reasonDetail: string,
  ): EvidenceRecord {
    if (prepared.reservation_id) {
      this.ledger.release(prepared.reservation_id)
    }
    return this.receipts.append({
      timestamp: this.nowIso(),
      event_type: 'action_decision',
      decision: 'deny',
      reason_code: reasonCode,
      reason_detail: reasonDetail,
      grant_id: prepared.grant?.grant_id ?? null,
      parent_grant_id: prepared.grant?.parent_grant_id ?? null,
      actor_id: prepared.grant?.subject_id ?? 'anonymous',
      verb,
      resource: prepared.canonical_resource,
      params_digest: prepared.params_digest,
      approval_id: prepared.approval_id,
      budget_reserved: resourceMapToArray(prepared.estimated_cost),
      budget_committed: [],
    })
  }

  /**
   * Authorizes, reserves budget, executes the registered tool handler,
   * commits actual usage (refunding unused remainder), and returns the signed receipt.
   */
  async executeAction(request: ActionRequest): Promise<ActionExecutionResult> {
    const prepared = this.authorizeAndReserve(request)
    if (!prepared.allowed) {
      if (!prepared.receipt) {
        throw new Error('Denied authorization must always emit a signed receipt')
      }
      return {
        allowed: false,
        reason_code: prepared.reason_code,
        reason_detail: prepared.reason_detail,
        receipt: prepared.receipt,
      }
    }

    const handler = this.tools.get(request.verb)
    if (!handler) {
      const receipt = this.releasePreparedAction(
        prepared,
        request.verb,
        'unknown_tool',
        `No local tool handler registered for verb '${request.verb}'`,
      )
      return {
        allowed: false,
        reason_code: 'unknown_tool',
        reason_detail: receipt.reason_detail,
        receipt,
      }
    }

    try {
      // Invariant 6: tool context exposes only sandboxed path and params, never gateway/ledger/keys.
      const result = await handler({
        workspaceRoot: this.workspaceRoot,
        resolvedResource: prepared.resolved_resource ?? '',
        params: request.params ?? {},
      })
      const receipt = this.commitPreparedAction(
        prepared,
        request.verb,
        result.actualCost,
      )
      return {
        allowed: true,
        reason_code: 'ok',
        reason_detail: receipt.reason_detail,
        receipt,
        output: result.output,
      }
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : String(error)
      const receipt = this.releasePreparedAction(
        prepared,
        request.verb,
        'execution_error',
        `Tool execution failed and reservation was rolled back: ${detail}`,
      )
      return {
        allowed: false,
        reason_code: 'execution_error',
        reason_detail: receipt.reason_detail,
        receipt,
      }
    }
  }
}
