import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import {
  newUuidV4,
  signEvidenceRecord,
  verifyEvidenceRecordSignature,
} from './crypto.ts'
import {
  GENESIS_RECEIPT_HASH,
  RECEIPT_SCHEMA_VERSION,
  type EvidenceDecision,
  type EvidenceEventType,
  type EvidenceRecord,
  type KeyPair,
  type ReasonCode,
  type ReceiptChainVerification,
  type ResourceAmount,
  type UnsignedEvidencePayload,
} from './types.ts'

export type AppendReceiptInput = {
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
}

export class ReceiptStore {
  private records: EvidenceRecord[]
  private gatewayKeyPair: KeyPair
  private logPath: string | null

  constructor(gatewayKeyPair: KeyPair, logPath?: string | null) {
    this.gatewayKeyPair = gatewayKeyPair
    this.logPath = logPath ?? null
    this.records = []

    if (this.logPath && existsSync(this.logPath)) {
      const existing = readReceiptsFromJsonl(this.logPath)
      if (existing.length > 0) {
        const check = verifyReceiptChain(existing, this.gatewayKeyPair.public_key)
        if (!check.valid) {
          throw new Error(
            `Existing receipt log at ${this.logPath} failed integrity check: ${check.error}`,
          )
        }
        this.records = existing
      }
    }
  }

  getGatewayPublicKey(): string {
    return this.gatewayKeyPair.public_key
  }

  getLogPath(): string | null {
    return this.logPath
  }

  getRecords(): EvidenceRecord[] {
    return [...this.records]
  }

  append(input: AppendReceiptInput): EvidenceRecord {
    const sequence = this.records.length
    const prevHash =
      sequence === 0
        ? GENESIS_RECEIPT_HASH
        : this.records[sequence - 1].receipt_hash

    const payload: UnsignedEvidencePayload = {
      schema_version: RECEIPT_SCHEMA_VERSION,
      receipt_id: newUuidV4(),
      sequence,
      timestamp: input.timestamp,
      event_type: input.event_type,
      decision: input.decision,
      reason_code: input.reason_code,
      reason_detail: input.reason_detail,
      grant_id: input.grant_id,
      parent_grant_id: input.parent_grant_id,
      actor_id: input.actor_id,
      verb: input.verb,
      resource: input.resource,
      params_digest: input.params_digest,
      approval_id: input.approval_id,
      budget_reserved: input.budget_reserved,
      budget_committed: input.budget_committed,
      prev_receipt_hash: prevHash,
      gateway_public_key: this.gatewayKeyPair.public_key,
    }

    const record = signEvidenceRecord(payload, this.gatewayKeyPair.private_key)
    this.records.push(record)

    if (this.logPath) {
      mkdirSync(path.dirname(this.logPath), { recursive: true })
      appendFileSync(this.logPath, `${JSON.stringify(record)}\n`, 'utf8')
    }

    return record
  }

  verify(): ReceiptChainVerification {
    return verifyReceiptChain(this.records, this.gatewayKeyPair.public_key)
  }
}

export function readReceiptsFromJsonl(filePath: string): EvidenceRecord[] {
  const raw = readFileSync(filePath, 'utf8')
  const lines = raw
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
  return lines.map((line, index) => {
    try {
      return JSON.parse(line) as EvidenceRecord
    } catch (error) {
      throw new Error(
        `Invalid JSON on receipt log line ${index + 1}: ${String(error)}`,
      )
    }
  })
}

export type VerifyReceiptChainOptions = {
  allowEmpty?: boolean
}

export function verifyReceiptChain(
  records: EvidenceRecord[],
  expectedGatewayPublicKey?: string,
  options: VerifyReceiptChainOptions = {},
): ReceiptChainVerification {
  const allowEmpty = options.allowEmpty ?? false
  if (records.length === 0) {
    if (allowEmpty) {
      return { valid: true, checked: 0 }
    }
    return {
      valid: false,
      checked: 0,
      error: 'Receipt chain is empty',
    }
  }

  let expectedPrevHash = GENESIS_RECEIPT_HASH
  let pinnedPublicKey = expectedGatewayPublicKey ?? null
  const seenReceiptIds = new Set<string>()
  let prevTimestampMs: number | null = null

  for (let i = 0; i < records.length; i += 1) {
    const record = records[i]

    if (record.schema_version !== RECEIPT_SCHEMA_VERSION) {
      return {
        valid: false,
        checked: i,
        failed_sequence: i,
        error: `Unexpected schema_version at index ${i}: ${String(record.schema_version)}`,
      }
    }

    if (
      typeof record.receipt_id !== 'string' ||
      record.receipt_id.length === 0
    ) {
      return {
        valid: false,
        checked: i,
        failed_sequence: i,
        error: `Missing or invalid receipt_id at sequence ${i}`,
      }
    }

    if (seenReceiptIds.has(record.receipt_id)) {
      return {
        valid: false,
        checked: i,
        failed_sequence: i,
        error: `Duplicate receipt_id at sequence ${i}: ${record.receipt_id}`,
      }
    }
    seenReceiptIds.add(record.receipt_id)

    const timestampMs = Date.parse(record.timestamp)
    if (!Number.isFinite(timestampMs)) {
      return {
        valid: false,
        checked: i,
        failed_sequence: i,
        error: `Invalid timestamp at sequence ${i}: ${String(record.timestamp)}`,
      }
    }
    if (prevTimestampMs !== null && timestampMs < prevTimestampMs) {
      return {
        valid: false,
        checked: i,
        failed_sequence: i,
        error: `Timestamp regression at sequence ${i}: ${record.timestamp} precedes previous receipt timestamp`,
      }
    }

    if (record.sequence !== i) {
      return {
        valid: false,
        checked: i,
        failed_sequence: i,
        error: `Sequence gap or reordering at index ${i}: found sequence ${String(record.sequence)}`,
      }
    }

    if (record.prev_receipt_hash !== expectedPrevHash) {
      return {
        valid: false,
        checked: i,
        failed_sequence: i,
        error: `Hash chain break at sequence ${i}: expected prev_receipt_hash ${expectedPrevHash}, got ${record.prev_receipt_hash}`,
      }
    }

    if (pinnedPublicKey === null) {
      pinnedPublicKey = record.gateway_public_key
    } else if (record.gateway_public_key !== pinnedPublicKey) {
      return {
        valid: false,
        checked: i,
        failed_sequence: i,
        error: `Unexpected gateway_public_key at sequence ${i}`,
      }
    }

    if (!verifyEvidenceRecordSignature(record)) {
      return {
        valid: false,
        checked: i,
        failed_sequence: i,
        error: `Invalid receipt hash or Ed25519 signature at sequence ${i}`,
      }
    }

    expectedPrevHash = record.receipt_hash
    prevTimestampMs = timestampMs
  }

  return {
    valid: true,
    checked: records.length,
  }
}
