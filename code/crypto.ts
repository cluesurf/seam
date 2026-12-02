import {
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomUUID,
  sign,
  verify,
} from 'node:crypto'
import type {
  ApprovalToken,
  CapabilityGrant,
  EvidenceRecord,
  KeyPair,
  UnsignedApprovalToken,
  UnsignedCapabilityGrant,
  UnsignedEvidencePayload,
} from './types.ts'

const GRANT_DOMAIN_PREFIX = 'seam:grant:v0.1\n'
const APPROVAL_DOMAIN_PREFIX = 'seam:approval:v0.1\n'
const RECEIPT_DOMAIN_PREFIX = 'seam:receipt:v0.1\n'

export function newUuidV4(): string {
  return randomUUID()
}

function canonicalizeValue(value: unknown, seen: WeakSet<object>): string {
  if (value === null) {
    return 'null'
  }
  const kind = typeof value
  if (kind === 'boolean') {
    return value ? 'true' : 'false'
  }
  if (kind === 'number') {
    if (!Number.isFinite(value as number)) {
      throw new Error('Cannot canonicalize non-finite number')
    }
    return Object.is(value, -0) ? '0' : JSON.stringify(value)
  }
  if (kind === 'string') {
    return JSON.stringify(value)
  }
  if (kind === 'object') {
    const obj = value as object
    if (seen.has(obj)) {
      throw new Error('Cannot canonicalize cyclic structure')
    }
    seen.add(obj)
    try {
      if (Array.isArray(value)) {
        const items = value.map(item =>
          item === undefined ? 'null' : canonicalizeValue(item, seen),
        )
        return `[${items.join(',')}]`
      }
      const record = value as Record<string, unknown>
      const keys = Object.keys(record)
        .filter(key => record[key] !== undefined)
        .sort()
      const entries = keys.map(
        key => `${JSON.stringify(key)}:${canonicalizeValue(record[key], seen)}`,
      )
      return `{${entries.join(',')}}`
    } finally {
      seen.delete(obj)
    }
  }
  throw new Error(`Unsupported value type in canonicalJson: ${kind}`)
}

/**
 * Deterministic canonical JSON serialization with recursively sorted object keys.
 * Rejects non-finite numbers, cyclic structures, and unsupported types consistently.
 */
export function canonicalJson(value: unknown): string {
  return canonicalizeValue(value, new WeakSet<object>())
}

export function sha256Hex(input: string | Uint8Array): string {
  return createHash('sha256').update(input).digest('hex')
}

export function digestParams(params: unknown): string {
  return sha256Hex(canonicalJson(params))
}

export function generateEd25519KeyPair(): KeyPair {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const publicDer = publicKey.export({ format: 'der', type: 'spki' })
  const privateDer = privateKey.export({ format: 'der', type: 'pkcs8' })
  return {
    public_key: Buffer.from(publicDer).toString('base64'),
    private_key: Buffer.from(privateDer).toString('base64'),
  }
}

export function signPayload(
  privateKeyBase64: string,
  domainPrefix: string,
  payload: string,
): string {
  const privateKey = createPrivateKey({
    key: Buffer.from(privateKeyBase64, 'base64'),
    format: 'der',
    type: 'pkcs8',
  })
  const data = Buffer.from(`${domainPrefix}${payload}`, 'utf8')
  return sign(null, data, privateKey).toString('base64')
}

export function verifyPayload(
  publicKeyBase64: string,
  domainPrefix: string,
  payload: string,
  signatureBase64: string,
): boolean {
  try {
    const publicKey = createPublicKey({
      key: Buffer.from(publicKeyBase64, 'base64'),
      format: 'der',
      type: 'spki',
    })
    const data = Buffer.from(`${domainPrefix}${payload}`, 'utf8')
    const signature = Buffer.from(signatureBase64, 'base64')
    if (signature.length !== 64) {
      return false
    }
    return verify(null, data, publicKey, signature)
  } catch {
    return false
  }
}

export function signCapabilityGrant(
  unsigned: UnsignedCapabilityGrant,
  issuerPrivateKeyBase64: string,
): CapabilityGrant {
  const payload = canonicalJson(unsigned)
  const signature = signPayload(
    issuerPrivateKeyBase64,
    GRANT_DOMAIN_PREFIX,
    payload,
  )
  return { ...unsigned, signature }
}

export function verifyCapabilityGrantSignature(grant: CapabilityGrant): boolean {
  try {
    const { signature, ...unsigned } = grant
    if (typeof signature !== 'string' || signature.length === 0) {
      return false
    }
    const payload = canonicalJson(unsigned)
    return verifyPayload(
      grant.issuer_public_key,
      GRANT_DOMAIN_PREFIX,
      payload,
      signature,
    )
  } catch {
    return false
  }
}

export function signApprovalToken(
  unsigned: UnsignedApprovalToken,
  approverPrivateKeyBase64: string,
): ApprovalToken {
  const payload = canonicalJson(unsigned)
  const signature = signPayload(
    approverPrivateKeyBase64,
    APPROVAL_DOMAIN_PREFIX,
    payload,
  )
  return { ...unsigned, signature }
}

export function verifyApprovalTokenSignature(token: ApprovalToken): boolean {
  try {
    const { signature, ...unsigned } = token
    if (typeof signature !== 'string' || signature.length === 0) {
      return false
    }
    const payload = canonicalJson(unsigned)
    return verifyPayload(
      token.approver_public_key,
      APPROVAL_DOMAIN_PREFIX,
      payload,
      signature,
    )
  } catch {
    return false
  }
}

export function computeEvidenceHash(payload: UnsignedEvidencePayload): string {
  return sha256Hex(canonicalJson(payload))
}

export function signEvidenceRecord(
  payload: UnsignedEvidencePayload,
  gatewayPrivateKeyBase64: string,
): EvidenceRecord {
  const receiptHash = computeEvidenceHash(payload)
  const signature = signPayload(
    gatewayPrivateKeyBase64,
    RECEIPT_DOMAIN_PREFIX,
    receiptHash,
  )
  return {
    ...payload,
    receipt_hash: receiptHash,
    signature,
  }
}

export function verifyEvidenceRecordSignature(record: EvidenceRecord): boolean {
  try {
    const { receipt_hash: receiptHash, signature, ...unsigned } = record
    if (typeof receiptHash !== 'string' || typeof signature !== 'string') {
      return false
    }
    const expectedHash = computeEvidenceHash(unsigned)
    if (expectedHash !== receiptHash) {
      return false
    }
    return verifyPayload(
      record.gateway_public_key,
      RECEIPT_DOMAIN_PREFIX,
      receiptHash,
      signature,
    )
  } catch {
    return false
  }
}
