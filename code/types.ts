export const GRANT_SCHEMA_VERSION = 'keel.grant.v0.1' as const
export const APPROVAL_SCHEMA_VERSION = 'keel.approval.v0.1' as const
export const RECEIPT_SCHEMA_VERSION = 'keel.receipt.v0.1' as const

export const GENESIS_RECEIPT_HASH = '0'.repeat(64)

export type ResourceAmount = {
  unit: string
  amount: number
}

export type ResourceMap = Record<string, number>

export type KeyPair = {
  public_key: string
  private_key: string
}

export type UnsignedCapabilityGrant = {
  schema_version: typeof GRANT_SCHEMA_VERSION
  grant_id: string
  parent_grant_id: string | null
  issuer_id: string
  issuer_public_key: string
  subject_id: string
  subject_public_key: string | null
  verbs: string[]
  resource_scopes: string[]
  budget: ResourceAmount[]
  requires_approval_verbs: string[]
  approval_threshold: ResourceAmount[]
  issued_at: string
  expires_at: string
}

export type CapabilityGrant = UnsignedCapabilityGrant & {
  signature: string
}

export type UnsignedApprovalToken = {
  schema_version: typeof APPROVAL_SCHEMA_VERSION
  approval_id: string
  grant_id: string
  verb: string
  resource: string
  params_digest: string
  nonce: string
  approver_id: string
  approver_public_key: string
  issued_at: string
  expires_at: string
}

export type ApprovalToken = UnsignedApprovalToken & {
  signature: string
}

export type EvidenceEventType =
  | 'action_decision'
  | 'grant_issued'
  | 'grant_delegated'
  | 'grant_revoked'

export type EvidenceDecision = 'allow' | 'deny' | 'recorded'

export type ReasonCode =
  | 'ok'
  | 'missing_grant'
  | 'invalid_signature'
  | 'untrusted_issuer'
  | 'invalid_ancestor_chain'
  | 'grant_not_yet_valid'
  | 'grant_expired'
  | 'grant_revoked'
  | 'ancestor_revoked'
  | 'verb_not_allowed'
  | 'path_traversal_blocked'
  | 'sensitive_file_blocked'
  | 'resource_out_of_scope'
  | 'insufficient_budget'
  | 'invalid_budget'
  | 'approval_required'
  | 'invalid_approval_signature'
  | 'untrusted_approver'
  | 'approval_expired'
  | 'approval_scope_mismatch'
  | 'approval_params_mismatch'
  | 'approval_replayed'
  | 'delegation_verb_escalation'
  | 'delegation_scope_escalation'
  | 'delegation_expiry_escalation'
  | 'delegation_budget_escalation'
  | 'delegation_approval_weakened'
  | 'self_escalation_blocked'
  | 'unknown_tool'
  | 'execution_error'
  | 'invalid_params'
  | 'duplicate_grant'
  | 'accounting_overrun'
  | 'schema_tamper_detected'

export type UnsignedEvidencePayload = {
  schema_version: typeof RECEIPT_SCHEMA_VERSION
  receipt_id: string
  sequence: number
  timestamp: string
  event_type: EvidenceEventType
  decision: EvidenceDecision
  reason_code: ReasonCode
  reason_detail: string
  grant_id: string | null
  parent_grant_id: string | null
  actor_id: string
  verb: string | null
  resource: string | null
  params_digest: string | null
  approval_id: string | null
  budget_reserved: ResourceAmount[]
  budget_committed: ResourceAmount[]
  prev_receipt_hash: string
  gateway_public_key: string
}

export type EvidenceRecord = UnsignedEvidencePayload & {
  receipt_hash: string
  signature: string
}

export type ActionRequest = {
  grant_id: string | null
  verb: string
  resource: string
  params: Record<string, unknown>
  estimated_cost?: ResourceMap
  approval?: ApprovalToken | null
}

export type AuthorizationOutcome = {
  allowed: boolean
  reason_code: ReasonCode
  reason_detail: string
  receipt: EvidenceRecord
  reservation_id?: string
  resolved_resource?: string
  estimated_cost?: ResourceMap
}

export type ActionExecutionResult = {
  allowed: boolean
  reason_code: ReasonCode
  reason_detail: string
  receipt: EvidenceRecord
  output?: unknown
}

export type ToolContext = {
  workspaceRoot: string
  resolvedResource: string
  params: Record<string, unknown>
}

export type ToolExecutionResult = {
  output: unknown
  actualCost?: ResourceMap
}

export type ToolHandler = (
  ctx: ToolContext,
) => Promise<ToolExecutionResult> | ToolExecutionResult

export type BudgetAccountSnapshot = {
  grant_id: string
  parent_grant_id: string | null
  available: ResourceMap
  reserved: ResourceMap
  committed: ResourceMap
}

export type ReceiptChainVerification = {
  valid: boolean
  checked: number
  error?: string
  failed_sequence?: number
}
