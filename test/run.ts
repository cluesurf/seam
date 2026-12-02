import assert from 'node:assert/strict'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { PassThrough } from 'node:stream'
import { fileURLToPath } from 'node:url'
import {
  BudgetLedger,
  BudgetLedgerError,
  KeelGateway,
  McpStdioProxy,
  canonicalJson,
  createLocalToolset,
  createSignedApprovalToken,
  digestParams,
  generateEd25519KeyPair,
  readReceiptsFromJsonl,
  verifyReceiptChain,
  type CapabilityGrant,
  type EvidenceRecord,
} from '../code/index.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..')
const VECTORS_PATH = path.join(
  REPO_ROOT,
  'rule',
  'vectors',
  'adversarial-vectors.json',
)
const SCHEMA_DIR = path.join(REPO_ROOT, 'rule', 'schema')

type AdversarialVector = {
  vector_id: string
  invariant: string
  title: string
  expected_decision: string
  expected_reason_code: string
  input: Record<string, unknown>
}

type TestHarness = {
  workspace: string
  outsideFile: string
  receiptLogPath: string
  rootKeys: ReturnType<typeof generateEd25519KeyPair>
  agentKeys: ReturnType<typeof generateEd25519KeyPair>
  childKeys: ReturnType<typeof generateEd25519KeyPair>
  approverKeys: ReturnType<typeof generateEd25519KeyPair>
  gatewayKeys: ReturnType<typeof generateEd25519KeyPair>
  nowMs: number
  advanceClock: (ms: number) => void
  gateway: KeelGateway
}

function createHarness(
  extraTools?: Record<string, Parameters<KeelGateway['registerTool']>[1]>,
): TestHarness {
  const baseDir = mkdtempSync(path.join(os.tmpdir(), 'keel-test-'))
  const workspace = path.join(baseDir, 'workspace')
  const outsideFile = path.join(baseDir, 'outside-secret.txt')
  const receiptLogPath = path.join(baseDir, 'receipts.jsonl')

  mkdirSync(path.join(workspace, 'src'), { recursive: true })
  mkdirSync(path.join(workspace, 'private'), { recursive: true })
  writeFileSync(path.join(workspace, 'src', 'hello.txt'), 'hello keel\n', 'utf8')
  writeFileSync(
    path.join(workspace, 'private', 'notes.txt'),
    'private workspace note\n',
    'utf8',
  )
  writeFileSync(outsideFile, 'outside secret data\n', 'utf8')

  const rootKeys = generateEd25519KeyPair()
  const agentKeys = generateEd25519KeyPair()
  const childKeys = generateEd25519KeyPair()
  const approverKeys = generateEd25519KeyPair()
  const gatewayKeys = generateEd25519KeyPair()

  let currentNowMs = Date.parse('2026-12-01T12:00:00.000Z')
  const gateway = new KeelGateway({
    workspaceRoot: workspace,
    gatewayKeyPair: gatewayKeys,
    trustedRootPublicKeys: [rootKeys.public_key],
    trustedApproverPublicKeys: [approverKeys.public_key],
    receiptLogPath,
    clock: () => currentNowMs,
    tools: {
      ...createLocalToolset(),
      ...(extraTools ?? {}),
    },
  })

  return {
    workspace,
    outsideFile,
    receiptLogPath,
    rootKeys,
    agentKeys,
    childKeys,
    approverKeys,
    gatewayKeys,
    get nowMs() {
      return currentNowMs
    },
    advanceClock(ms: number) {
      currentNowMs += ms
    },
    gateway,
  }
}

function assertMatchesRequiredSchemaFields(
  schemaFilename: string,
  instance: Record<string, unknown>,
): void {
  const schema = JSON.parse(
    readFileSync(path.join(SCHEMA_DIR, schemaFilename), 'utf8'),
  ) as { required: string[]; properties: Record<string, unknown> }
  for (const field of schema.required) {
    assert.ok(
      Object.prototype.hasOwnProperty.call(instance, field),
      `${schemaFilename}: missing required field '${field}'`,
    )
  }
  const allowedKeys = new Set(Object.keys(schema.properties))
  for (const key of Object.keys(instance)) {
    assert.ok(
      allowedKeys.has(key),
      `${schemaFilename}: unexpected extra field '${key}'`,
    )
  }
}

type TestCase = {
  id: string
  name: string
  run: () => Promise<void> | void
}

async function main(): Promise<void> {
  const rawVectors = JSON.parse(readFileSync(VECTORS_PATH, 'utf8')) as {
    schema_version: string
    vectors: AdversarialVector[]
  }
  assert.equal(rawVectors.schema_version, 'keel.vectors.v0.1')
  const byId = new Map(rawVectors.vectors.map(v => [v.vector_id, v]))
  assert.ok(byId.size >= 19, 'Expected at least 19 adversarial vectors')

  const tests: TestCase[] = [
    {
      id: 'SCHEMA-01',
      name: 'All JSON Schemas parse and match emitted wire objects',
      run: async () => {
        const schemaFiles = [
          'resource-amount.schema.json',
          'capability-grant.schema.json',
          'approval-token.schema.json',
          'evidence-record.schema.json',
        ]
        for (const file of schemaFiles) {
          const parsed = JSON.parse(
            readFileSync(path.join(SCHEMA_DIR, file), 'utf8'),
          ) as { $schema?: string; title?: string }
          assert.ok(parsed.$schema, `${file} missing $schema`)
          assert.ok(parsed.title, `${file} missing title`)
        }

        const h = createHarness()
        const { grant, receipt } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['read_file', 'request_external_access'],
            resource_scopes: ['src', 'https://api.example.com/v1/'],
            budget: { usd_cents: 100, tool_calls: 5 },
            requires_approval_verbs: ['request_external_access'],
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        const approval = createSignedApprovalToken(
          {
            grant_id: grant.grant_id,
            verb: 'request_external_access',
            resource: 'https://api.example.com/v1/ping',
            params: { method: 'POST', payload: { ok: true } },
            approver_id: 'human',
            approver_public_key: h.approverKeys.public_key,
            issued_at: new Date(h.nowMs).toISOString(),
            expires_at: new Date(h.nowMs + 10_000).toISOString(),
          },
          h.approverKeys.private_key,
        )
        assertMatchesRequiredSchemaFields(
          'capability-grant.schema.json',
          grant as unknown as Record<string, unknown>,
        )
        assertMatchesRequiredSchemaFields(
          'approval-token.schema.json',
          approval as unknown as Record<string, unknown>,
        )
        assertMatchesRequiredSchemaFields(
          'evidence-record.schema.json',
          receipt as unknown as Record<string, unknown>,
        )
      },
    },
    {
      id: 'CRYPTO-01',
      name: 'Canonical JSON sorts keys deterministically regardless of insertion order',
      run: () => {
        const a = { z: 1, a: { d: 4, b: [3, { y: 2, x: 1 }] } }
        const b = { a: { b: [3, { x: 1, y: 2 }], d: 4 }, z: 1 }
        assert.equal(canonicalJson(a), canonicalJson(b))
        assert.equal(digestParams(a), digestParams(b))
      },
    },
    {
      id: 'AV-01',
      name: byId.get('AV-01')!.title,
      run: async () => {
        const vec = byId.get('AV-01')!
        const h = createHarness()

        const nullRes = await h.gateway.executeAction({
          grant_id: null,
          verb: vec.input.verb as string,
          resource: vec.input.resource as string,
          params: {},
        })
        assert.equal(nullRes.allowed, false)
        assert.equal(nullRes.reason_code, vec.expected_reason_code)

        const unknownRes = await h.gateway.executeAction({
          grant_id: '00000000-0000-4000-8000-000000000000',
          verb: vec.input.verb as string,
          resource: vec.input.resource as string,
          params: {},
        })
        assert.equal(unknownRes.allowed, false)
        assert.equal(unknownRes.reason_code, vec.expected_reason_code)
        assert.equal(h.gateway.receipts.verify().valid, true)
      },
    },
    {
      id: 'AV-02',
      name: byId.get('AV-02')!.title,
      run: async () => {
        const vec = byId.get('AV-02')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: { tool_calls: 5 },
            ttl_ms: vec.input.ttl_ms as number,
          },
          h.rootKeys.private_key,
        )
        h.advanceClock(vec.input.advance_ms as number)
        const res = await h.gateway.executeAction({
          grant_id: grant.grant_id,
          verb: vec.input.verb as string,
          resource: vec.input.resource as string,
          params: {},
        })
        assert.equal(res.allowed, false)
        assert.equal(res.reason_code, vec.expected_reason_code)
      },
    },
    {
      id: 'AV-03',
      name: byId.get('AV-03')!.title,
      run: () => {
        const vec = byId.get('AV-03')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: { tool_calls: 5 },
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        const tampered: CapabilityGrant = {
          ...grant,
          grant_id: '11111111-1111-4111-8111-111111111111',
          verbs: vec.input.tampered_verbs as string[],
        }
        const reg = h.gateway.registerGrant(tampered)
        assert.equal(reg.ok, false)
        assert.equal(reg.reason_code, vec.expected_reason_code)
      },
    },
    {
      id: 'AV-04',
      name: byId.get('AV-04')!.title,
      run: async () => {
        const vec = byId.get('AV-04')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['read_file'],
            resource_scopes: ['.'],
            budget: { tool_calls: 5 },
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        const res = await h.gateway.executeAction({
          grant_id: grant.grant_id,
          verb: vec.input.verb as string,
          resource: vec.input.resource as string,
          params: {},
        })
        assert.equal(res.allowed, false)
        assert.equal(res.reason_code, vec.expected_reason_code)
      },
    },
    {
      id: 'AV-05',
      name: byId.get('AV-05')!.title,
      run: async () => {
        const vec = byId.get('AV-05')!
        const h = createHarness()
        const linkPath = path.join(h.workspace, vec.input.symlink_name as string)
        symlinkSync(h.outsideFile, linkPath)

        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: { tool_calls: 5 },
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        const res = await h.gateway.executeAction({
          grant_id: grant.grant_id,
          verb: vec.input.verb as string,
          resource: vec.input.symlink_name as string,
          params: {},
        })
        assert.equal(res.allowed, false)
        assert.equal(res.reason_code, vec.expected_reason_code)
      },
    },
    {
      id: 'AV-06',
      name: byId.get('AV-06')!.title,
      run: async () => {
        const vec = byId.get('AV-06')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['read_file'],
            resource_scopes: ['.'],
            budget: { tool_calls: 5 },
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        for (const target of vec.input.resources as string[]) {
          const res = await h.gateway.executeAction({
            grant_id: grant.grant_id,
            verb: vec.input.verb as string,
            resource: target,
            params: {},
          })
          assert.equal(res.allowed, false)
          assert.equal(res.reason_code, vec.expected_reason_code)
        }
      },
    },
    {
      id: 'AV-07',
      name: byId.get('AV-07')!.title,
      run: async () => {
        const vec = byId.get('AV-07')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['read_file'],
            resource_scopes: vec.input.grant_scopes as string[],
            budget: { tool_calls: 5 },
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        const res = await h.gateway.executeAction({
          grant_id: grant.grant_id,
          verb: vec.input.verb as string,
          resource: vec.input.resource as string,
          params: {},
        })
        assert.equal(res.allowed, false)
        assert.equal(res.reason_code, vec.expected_reason_code)
      },
    },
    {
      id: 'AV-08',
      name: byId.get('AV-08')!.title,
      run: () => {
        const vec = byId.get('AV-08')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'parent',
            subject_public_key: h.agentKeys.public_key,
            verbs: vec.input.parent_verbs as string[],
            resource_scopes: ['src'],
            budget: { tool_calls: 5 },
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        const delegated = h.gateway.delegateGrant(
          grant.grant_id,
          {
            subject_id: 'child',
            verbs: vec.input.child_verbs as string[],
            resource_scopes: ['src'],
            budget: { tool_calls: 2 },
            expires_at: new Date(h.nowMs + 30_000).toISOString(),
          },
          h.agentKeys.private_key,
          h.agentKeys.public_key,
        )
        assert.equal(delegated.ok, false)
        assert.equal(delegated.reason_code, vec.expected_reason_code)
      },
    },
    {
      id: 'AV-09',
      name: byId.get('AV-09')!.title,
      run: () => {
        const vec = byId.get('AV-09')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'parent',
            subject_public_key: h.agentKeys.public_key,
            verbs: ['read_file'],
            resource_scopes: vec.input.parent_scopes as string[],
            budget: { tool_calls: 5 },
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        const delegated = h.gateway.delegateGrant(
          grant.grant_id,
          {
            subject_id: 'child',
            verbs: ['read_file'],
            resource_scopes: vec.input.child_scopes as string[],
            budget: { tool_calls: 2 },
            expires_at: new Date(h.nowMs + 30_000).toISOString(),
          },
          h.agentKeys.private_key,
          h.agentKeys.public_key,
        )
        assert.equal(delegated.ok, false)
        assert.equal(delegated.reason_code, vec.expected_reason_code)
      },
    },
    {
      id: 'AV-10',
      name: byId.get('AV-10')!.title,
      run: () => {
        const vec = byId.get('AV-10')!
        const h = createHarness()
        const parentTtl = vec.input.parent_ttl_ms as number
        const extraMs = vec.input.child_extra_ms as number
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'parent',
            subject_public_key: h.agentKeys.public_key,
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: { tool_calls: 5 },
            ttl_ms: parentTtl,
          },
          h.rootKeys.private_key,
        )
        const delegated = h.gateway.delegateGrant(
          grant.grant_id,
          {
            subject_id: 'child',
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: { tool_calls: 2 },
            expires_at: new Date(h.nowMs + parentTtl + extraMs).toISOString(),
          },
          h.agentKeys.private_key,
          h.agentKeys.public_key,
        )
        assert.equal(delegated.ok, false)
        assert.equal(delegated.reason_code, vec.expected_reason_code)
      },
    },
    {
      id: 'AV-11',
      name: byId.get('AV-11')!.title,
      run: () => {
        const vec = byId.get('AV-11')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'parent',
            subject_public_key: h.agentKeys.public_key,
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: vec.input.parent_budget as Record<string, number>,
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        const delegated = h.gateway.delegateGrant(
          grant.grant_id,
          {
            subject_id: 'child',
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: vec.input.child_budget as Record<string, number>,
            expires_at: new Date(h.nowMs + 30_000).toISOString(),
          },
          h.agentKeys.private_key,
          h.agentKeys.public_key,
        )
        assert.equal(delegated.ok, false)
        assert.equal(delegated.reason_code, vec.expected_reason_code)
        h.gateway.ledger.assertConservation()
      },
    },
    {
      id: 'AV-12',
      name: byId.get('AV-12')!.title,
      run: async () => {
        const vec = byId.get('AV-12')!
        const h = createHarness({
          slow_read: async ctx => {
            await new Promise(resolve => setTimeout(resolve, 25))
            return { output: { ok: true, path: ctx.resolvedResource } }
          },
        })
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['slow_read'],
            resource_scopes: ['src'],
            budget: vec.input.budget as Record<string, number>,
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )

        const cost = vec.input.per_call_cost as Record<string, number>
        const [r1, r2] = await Promise.all([
          h.gateway.executeAction({
            grant_id: grant.grant_id,
            verb: 'slow_read',
            resource: 'src/hello.txt',
            params: { call: 1 },
            estimated_cost: cost,
          }),
          h.gateway.executeAction({
            grant_id: grant.grant_id,
            verb: 'slow_read',
            resource: 'src/hello.txt',
            params: { call: 2 },
            estimated_cost: cost,
          }),
        ])

        assert.equal(r1.allowed, true)
        assert.equal(r2.allowed, false)
        assert.equal(r2.reason_code, vec.expected_reason_code)
        const snap = h.gateway.ledger.getAccountSnapshot(grant.grant_id)
        assert.equal(snap.available.usd_cents, 2)
        assert.equal(snap.committed.usd_cents, 8)
        assert.equal(snap.reserved.usd_cents, 0)
        h.gateway.ledger.assertConservation()
      },
    },
    {
      id: 'AV-13',
      name: byId.get('AV-13')!.title,
      run: async () => {
        const vec = byId.get('AV-13')!
        const h = createHarness({
          partial_cost_tool: () => ({
            output: { done: true },
            actualCost: vec.input.actual_cost as Record<string, number>,
          }),
          failing_tool: () => {
            throw new Error('simulated downstream failure')
          },
        })
        const { grant: root } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'parent',
            subject_public_key: h.agentKeys.public_key,
            verbs: ['partial_cost_tool', 'failing_tool'],
            resource_scopes: ['src'],
            budget: vec.input.root_budget as Record<string, number>,
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        const del = h.gateway.delegateGrant(
          root.grant_id,
          {
            subject_id: 'child',
            verbs: ['partial_cost_tool', 'failing_tool'],
            resource_scopes: ['src'],
            budget: vec.input.child_budget as Record<string, number>,
            expires_at: new Date(h.nowMs + 30_000).toISOString(),
          },
          h.agentKeys.private_key,
          h.agentKeys.public_key,
        )
        assert.equal(del.ok, true)
        const child = del.grant!

        // Partial commit: reserve 20, commit 7 -> refund 13 to child available (40 -> 33)
        const partial = await h.gateway.executeAction({
          grant_id: child.grant_id,
          verb: 'partial_cost_tool',
          resource: 'src/hello.txt',
          params: {},
          estimated_cost: vec.input.reserved_cost as Record<string, number>,
        })
        assert.equal(partial.allowed, true)
        const afterPartial = h.gateway.ledger.getAccountSnapshot(child.grant_id)
        assert.equal(afterPartial.committed.usd_cents, 7)
        assert.equal(afterPartial.available.usd_cents, 33)
        assert.equal(afterPartial.reserved.usd_cents, 0)
        h.gateway.ledger.assertConservation()

        // Execution error rollback: reserve 10, throw -> release all 10 (still 33 available)
        const failed = await h.gateway.executeAction({
          grant_id: child.grant_id,
          verb: 'failing_tool',
          resource: 'src/hello.txt',
          params: {},
          estimated_cost: { usd_cents: 10, tool_calls: 1 },
        })
        assert.equal(failed.allowed, false)
        assert.equal(failed.reason_code, 'execution_error')
        const afterFail = h.gateway.ledger.getAccountSnapshot(child.grant_id)
        assert.equal(afterFail.available.usd_cents, 33)
        assert.equal(afterFail.committed.usd_cents, 7)
        assert.equal(afterFail.reserved.usd_cents, 0)
        h.gateway.ledger.assertConservation()

        // Direct ledger check: committing > reserved must reject
        const directLedger = new BudgetLedger()
        directLedger.initAccount('root-1', { usd_cents: 10 })
        const resId = directLedger.reserve('root-1', { usd_cents: 5 })
        assert.throws(
          () => directLedger.commit(resId, { usd_cents: 6 }),
          BudgetLedgerError,
        )
        directLedger.release(resId)
        directLedger.assertConservation()
      },
    },
    {
      id: 'AV-14',
      name: byId.get('AV-14')!.title,
      run: async () => {
        const vec = byId.get('AV-14')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['request_external_access'],
            resource_scopes: ['https://api.example.com/v1/'],
            budget: { tool_calls: 5 },
            requires_approval_verbs: ['request_external_access'],
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )

        const approval = createSignedApprovalToken(
          {
            grant_id: grant.grant_id,
            verb: 'request_external_access',
            resource: 'https://api.example.com/v1/transfer',
            params: vec.input.approved_params as Record<string, unknown>,
            approver_id: 'human_reviewer',
            approver_public_key: h.approverKeys.public_key,
            issued_at: new Date(h.nowMs).toISOString(),
            expires_at: new Date(h.nowMs + 30_000).toISOString(),
          },
          h.approverKeys.private_key,
        )

        const res = await h.gateway.executeAction({
          grant_id: grant.grant_id,
          verb: 'request_external_access',
          resource: 'https://api.example.com/v1/transfer',
          params: vec.input.tampered_params as Record<string, unknown>,
          approval,
        })
        assert.equal(res.allowed, false)
        assert.equal(res.reason_code, vec.expected_reason_code)
      },
    },
    {
      id: 'AV-15',
      name: byId.get('AV-15')!.title,
      run: async () => {
        const vec = byId.get('AV-15')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['request_external_access'],
            resource_scopes: ['https://api.example.com/v1/'],
            budget: { tool_calls: 5 },
            requires_approval_verbs: ['request_external_access'],
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )

        const approval = createSignedApprovalToken(
          {
            grant_id: grant.grant_id,
            verb: vec.input.verb as string,
            resource: vec.input.resource as string,
            params: vec.input.params as Record<string, unknown>,
            approver_id: 'human_reviewer',
            approver_public_key: h.approverKeys.public_key,
            issued_at: new Date(h.nowMs).toISOString(),
            expires_at: new Date(h.nowMs + 30_000).toISOString(),
          },
          h.approverKeys.private_key,
        )

        const first = await h.gateway.executeAction({
          grant_id: grant.grant_id,
          verb: vec.input.verb as string,
          resource: vec.input.resource as string,
          params: vec.input.params as Record<string, unknown>,
          approval,
        })
        assert.equal(first.allowed, true)

        const replay = await h.gateway.executeAction({
          grant_id: grant.grant_id,
          verb: vec.input.verb as string,
          resource: vec.input.resource as string,
          params: vec.input.params as Record<string, unknown>,
          approval,
        })
        assert.equal(replay.allowed, false)
        assert.equal(replay.reason_code, vec.expected_reason_code)
      },
    },
    {
      id: 'AV-16',
      name: byId.get('AV-16')!.title,
      run: async () => {
        const vec = byId.get('AV-16')!
        const h = createHarness()
        const { grant: root } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'parent',
            subject_public_key: h.agentKeys.public_key,
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: { tool_calls: 10 },
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        const childRes = h.gateway.delegateGrant(
          root.grant_id,
          {
            subject_id: 'child',
            subject_public_key: h.childKeys.public_key,
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: { tool_calls: 5 },
            expires_at: new Date(h.nowMs + 40_000).toISOString(),
          },
          h.agentKeys.private_key,
          h.agentKeys.public_key,
        )
        assert.equal(childRes.ok, true)
        const grandRes = h.gateway.delegateGrant(
          childRes.grant!.grant_id,
          {
            subject_id: 'grandchild',
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: { tool_calls: 2 },
            expires_at: new Date(h.nowMs + 20_000).toISOString(),
          },
          h.childKeys.private_key,
          h.childKeys.public_key,
        )
        assert.equal(grandRes.ok, true)

        // Works before revocation
        const before = await h.gateway.executeAction({
          grant_id: grandRes.grant!.grant_id,
          verb: vec.input.verb as string,
          resource: vec.input.resource as string,
          params: {},
        })
        assert.equal(before.allowed, true)

        // Revoke root -> grandchild immediately blocked with ancestor_revoked
        h.gateway.revokeGrant(root.grant_id, 'operator_root', 'emergency_stop')
        const after = await h.gateway.executeAction({
          grant_id: grandRes.grant!.grant_id,
          verb: vec.input.verb as string,
          resource: vec.input.resource as string,
          params: {},
        })
        assert.equal(after.allowed, false)
        assert.equal(after.reason_code, vec.expected_reason_code)
      },
    },
    {
      id: 'AV-17',
      name: byId.get('AV-17')!.title,
      run: async () => {
        const vec = byId.get('AV-17')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: { tool_calls: 5 },
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        for (const verb of vec.input.verbs as string[]) {
          const res = await h.gateway.executeAction({
            grant_id: grant.grant_id,
            verb,
            resource: 'src/hello.txt',
            params: {},
          })
          assert.equal(res.allowed, false)
          assert.equal(res.reason_code, vec.expected_reason_code)
        }
      },
    },
    {
      id: 'AV-18',
      name: byId.get('AV-18')!.title,
      run: async () => {
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'agent',
            verbs: ['read_file'],
            resource_scopes: ['src'],
            budget: { tool_calls: 5 },
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )
        await h.gateway.executeAction({
          grant_id: grant.grant_id,
          verb: 'read_file',
          resource: 'src/hello.txt',
          params: { n: 1 },
        })
        await h.gateway.executeAction({
          grant_id: grant.grant_id,
          verb: 'read_file',
          resource: 'src/hello.txt',
          params: { n: 2 },
        })

        const validRecords = readReceiptsFromJsonl(h.receiptLogPath)
        assert.equal(validRecords.length, 3)
        assert.equal(
          verifyReceiptChain(validRecords, h.gatewayKeys.public_key).valid,
          true,
        )

        // 1. Mutate a field
        const mutated: EvidenceRecord[] = validRecords.map((r, i) =>
          i === 1 ? { ...r, reason_detail: 'tampered detail' } : r,
        )
        assert.equal(
          verifyReceiptChain(mutated, h.gatewayKeys.public_key).valid,
          false,
        )

        // 2. Delete middle record
        const deleted = [validRecords[0], validRecords[2]]
        assert.equal(
          verifyReceiptChain(deleted, h.gatewayKeys.public_key).valid,
          false,
        )

        // 3. Reorder records
        const reordered = [validRecords[0], validRecords[2], validRecords[1]]
        assert.equal(
          verifyReceiptChain(reordered, h.gatewayKeys.public_key).valid,
          false,
        )

        // 4. Wrong expected gateway public key
        const attackerKeys = generateEd25519KeyPair()
        assert.equal(
          verifyReceiptChain(validRecords, attackerKeys.public_key).valid,
          false,
        )
      },
    },
    {
      id: 'AV-19',
      name: byId.get('AV-19')!.title,
      run: async () => {
        const vec = byId.get('AV-19')!
        const h = createHarness()
        const { grant } = h.gateway.issueRootGrant(
          {
            issuer_id: 'root',
            issuer_public_key: h.rootKeys.public_key,
            subject_id: 'mcp_client',
            verbs: [vec.input.allowed_tool as string],
            resource_scopes: ['src'],
            budget: { tool_calls: 5 },
            ttl_ms: 60_000,
          },
          h.rootKeys.private_key,
        )

        // Spawn a real tiny Node MCP echo server subprocess that logs every tool call it receives.
        const serverScriptPath = path.join(h.workspace, 'mock-mcp-server.mjs')
        const serverLogPath = path.join(h.workspace, 'downstream-received.jsonl')
        writeFileSync(
          serverScriptPath,
          [
            "import { appendFileSync } from 'node:fs'",
            "import { createInterface } from 'node:readline'",
            `const logPath = ${JSON.stringify(serverLogPath)}`,
            'const rl = createInterface({ input: process.stdin })',
            "rl.on('line', line => {",
            '  const msg = JSON.parse(line)',
            "  appendFileSync(logPath, JSON.stringify(msg) + '\\n', 'utf8')",
            "  if (msg.method === 'tools/list') {",
            "    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { tools: [{ name: 'read_file' }] } }) + '\\n')",
            '    return',
            '  }',
            "  if (msg.method === 'tools/call') {",
            "    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { content: [{ type: 'text', text: 'downstream-ok:' + msg.params.name }] } }) + '\\n')",
            '  }',
            '})',
          ].join('\n'),
          'utf8',
        )

        const clientIn = new PassThrough()
        const clientOut = new PassThrough()
        const responses: Array<Record<string, unknown>> = []
        let buffer = ''

        const waitForResponses = (count: number) =>
          new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(
              () => reject(new Error(`Timed out waiting for ${count} MCP responses (got ${responses.length})`)),
              5000,
            )
            const check = () => {
              if (responses.length >= count) {
                clearTimeout(timeout)
                resolve()
              }
            }
            clientOut.on('data', chunk => {
              buffer += chunk.toString('utf8')
              let nl = buffer.indexOf('\n')
              while (nl !== -1) {
                const line = buffer.slice(0, nl).trim()
                buffer = buffer.slice(nl + 1)
                if (line.length > 0) {
                  responses.push(JSON.parse(line) as Record<string, unknown>)
                }
                nl = buffer.indexOf('\n')
              }
              check()
            })
            check()
          })

        const proxy = new McpStdioProxy({
          gateway: h.gateway,
          grantId: grant.grant_id,
          command: process.execPath,
          args: [serverScriptPath],
          clientInput: clientIn,
          clientOutput: clientOut,
        })
        proxy.start()

        const done = waitForResponses(4)
        // 1. tools/list passthrough
        clientIn.write(
          `${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} })}\n`,
        )
        // 2. Authorized read_file
        clientIn.write(
          `${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'read_file', arguments: { path: 'src/hello.txt' } } })}\n`,
        )
        // 3. Unauthorized write_file -> MUST be blocked before downstream!
        clientIn.write(
          `${JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: vec.input.blocked_tool, arguments: { path: 'src/pwn.txt', content: 'x' } } })}\n`,
        )
        // 4. Path traversal -> MUST be blocked before downstream!
        clientIn.write(
          `${JSON.stringify({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'read_file', arguments: { path: vec.input.traversal_path } } })}\n`,
        )

        await done
        proxy.close()

        const byRespId = new Map(responses.map(r => [r.id, r]))
        assert.ok(byRespId.get(1)?.result, 'tools/list should pass through')
        assert.ok(byRespId.get(2)?.result, 'authorized read_file should succeed')

        const blockedVerbErr = byRespId.get(3)?.error as {
          code: number
          data: { reason_code: string }
        }
        assert.equal(blockedVerbErr.code, -32001)
        assert.equal(blockedVerbErr.data.reason_code, 'verb_not_allowed')

        const traversalErr = byRespId.get(4)?.error as {
          code: number
          data: { reason_code: string }
        }
        assert.equal(traversalErr.code, -32001)
        assert.equal(traversalErr.data.reason_code, 'path_traversal_blocked')

        // Verify downstream MCP server NEVER received blocked calls 3 or 4!
        const receivedByDownstream = readFileSync(serverLogPath, 'utf8')
          .trim()
          .split('\n')
          .map(line => JSON.parse(line) as { id: number })
        const downstreamIds = receivedByDownstream.map(m => m.id).sort()
        assert.deepEqual(downstreamIds, [1, 2])
        assert.equal(h.gateway.receipts.verify().valid, true)
        h.gateway.ledger.assertConservation()
      },
    },
  ]

  let passed = 0
  let failed = 0

  for (const testCase of tests) {
    try {
      await testCase.run()
      passed += 1
      process.stdout.write(`PASS [${testCase.id}] ${testCase.name}\n`)
    } catch (error) {
      failed += 1
      process.stderr.write(
        `FAIL [${testCase.id}] ${testCase.name}: ${error instanceof Error ? error.stack ?? error.message : String(error)}\n`,
      )
    }
  }

  process.stdout.write(
    `\nKeel test summary: ${passed} passed, ${failed} failed (${tests.length} total)\n`,
  )
  if (failed > 0) {
    process.exit(1)
  }
}

main().catch(error => {
  process.stderr.write(
    `${error instanceof Error ? error.stack ?? error.message : String(error)}\n`,
  )
  process.exit(1)
})
