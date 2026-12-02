import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { generateEd25519KeyPair } from './crypto.ts'
import { createSignedApprovalToken, SeamGateway } from './gateway.ts'
import { McpStdioProxy } from './mcp.ts'
import { readReceiptsFromJsonl, verifyReceiptChain } from './receipts.ts'
import { createLocalToolset } from './tools.ts'
import type { CapabilityGrant, KeyPair } from './types.ts'

function printUsage(): void {
  const lines = [
    'Seam CLI: Capability-Bounded AI Execution Gateway',
    '',
    'Usage:',
    '  node --experimental-strip-types code/cli.ts demo',
    '  node --experimental-strip-types code/cli.ts keygen [--out <dir>]',
    '  node --experimental-strip-types code/cli.ts verify-log <receipts.jsonl> --public-key <base64>',
    '  node --experimental-strip-types code/cli.ts mcp --grant <grant.json> --root-key <base64> [--gateway-key <dir-or-json>] [--state <state.json>] [--workspace <dir>] [--log <receipts.jsonl>] [--approver-key <base64>] [--pinned-tools-digest <sha256>] -- <cmd> [args...]',
  ]
  process.stdout.write(`${lines.join('\n')}\n`)
}

function loadKeyPairFromPath(keyPath: string): KeyPair {
  const resolved = path.resolve(keyPath)
  const stat = statSync(resolved)
  if (stat.isDirectory()) {
    const public_key = readFileSync(path.join(resolved, 'public.key'), 'utf8').trim()
    const private_key = readFileSync(path.join(resolved, 'private.key'), 'utf8').trim()
    if (!public_key || !private_key) {
      throw new Error(`Invalid keypair directory: ${resolved}`)
    }
    return { public_key, private_key }
  }
  const parsed = JSON.parse(readFileSync(resolved, 'utf8')) as Partial<KeyPair>
  if (
    typeof parsed.public_key !== 'string' ||
    parsed.public_key.length === 0 ||
    typeof parsed.private_key !== 'string' ||
    parsed.private_key.length === 0
  ) {
    throw new Error(`Invalid keypair JSON file: ${resolved}`)
  }
  return {
    public_key: parsed.public_key,
    private_key: parsed.private_key,
  }
}

export async function runDemo(): Promise<void> {
  const workspace = mkdtempSync(path.join(os.tmpdir(), 'seam-demo-'))
  const srcDir = path.join(workspace, 'src')
  mkdirSync(srcDir, { recursive: true })
  writeFileSync(
    path.join(srcDir, 'hello.txt'),
    'Seam separates AI intelligence from operational authority.\n',
    'utf8',
  )
  const receiptLogPath = path.join(workspace, 'receipts.jsonl')

  const rootKeys = generateEd25519KeyPair()
  const parentAgentKeys = generateEd25519KeyPair()
  const approverKeys = generateEd25519KeyPair()
  const gatewayKeys = generateEd25519KeyPair()

  const gateway = new SeamGateway({
    workspaceRoot: workspace,
    gatewayKeyPair: gatewayKeys,
    trustedRootPublicKeys: [rootKeys.public_key],
    trustedApproverPublicKeys: [approverKeys.public_key],
    receiptLogPath,
    tools: createLocalToolset(),
  })

  const out = (label: string, status: string, detail: string) => {
    process.stdout.write(`[${status}] ${label}: ${detail}\n`)
  }

  process.stdout.write('Seam Local Gateway Demo\n')
  process.stdout.write(`Workspace: ${workspace}\n\n`)

  // 1. Issue signed root grant
  const { grant: rootGrant } = gateway.issueRootGrant(
    {
      issuer_id: 'operator_root',
      issuer_public_key: rootKeys.public_key,
      subject_id: 'planner_agent',
      subject_public_key: parentAgentKeys.public_key,
      verbs: ['read_file', 'write_file', 'run_test', 'request_external_access'],
      resource_scopes: ['src', 'https://api.example.com/v1/'],
      budget: { usd_cents: 100, tool_calls: 10, bytes_written: 4096 },
      requires_approval_verbs: ['request_external_access'],
      ttl_ms: 60_000,
    },
    rootKeys.private_key,
  )
  out(
    '1. Root grant issued',
    'OK',
    `grant=${rootGrant.grant_id} budget={usd_cents:100, tool_calls:10, bytes_written:4096}`,
  )

  // 2. Delegate attenuated child grant
  const childExpiry = new Date(Date.now() + 30_000).toISOString()
  const delegated = gateway.delegateGrant(
    rootGrant.grant_id,
    {
      subject_id: 'worker_agent',
      verbs: ['read_file', 'write_file', 'request_external_access'],
      resource_scopes: ['src', 'https://api.example.com/v1/status'],
      budget: { usd_cents: 30, tool_calls: 4, bytes_written: 1024 },
      expires_at: childExpiry,
    },
    parentAgentKeys.private_key,
    parentAgentKeys.public_key,
  )
  if (!delegated.ok || !delegated.grant) {
    throw new Error(`Unexpected delegation failure: ${delegated.reason_detail}`)
  }
  const childGrant = delegated.grant
  out(
    '2. Attenuated child delegated',
    'OK',
    `child=${childGrant.grant_id} budget={usd_cents:30, tool_calls:4, bytes_written:1024}`,
  )

  // 3. Allowed workspace read + write
  const readRes = await gateway.executeAction({
    grant_id: childGrant.grant_id,
    verb: 'read_file',
    resource: 'src/hello.txt',
    params: { path: 'src/hello.txt' },
    estimated_cost: { usd_cents: 5, tool_calls: 1 },
  })
  out(
    '3. Allowed workspace read',
    readRes.allowed ? 'ALLOW' : 'DENY',
    `reason=${readRes.reason_code} receipt=#${readRes.receipt.sequence}`,
  )

  const writeRes = await gateway.executeAction({
    grant_id: childGrant.grant_id,
    verb: 'write_file',
    resource: 'src/report.txt',
    params: { path: 'src/report.txt', content: 'Verified inside src scope.\n' },
    estimated_cost: { usd_cents: 5, tool_calls: 1 },
  })
  out(
    '4. Allowed workspace write',
    writeRes.allowed ? 'ALLOW' : 'DENY',
    `reason=${writeRes.reason_code} receipt=#${writeRes.receipt.sequence}`,
  )

  // 4. Blocked ../ traversal
  const traversalRes = await gateway.executeAction({
    grant_id: childGrant.grant_id,
    verb: 'read_file',
    resource: '../../etc/passwd',
    params: { path: '../../etc/passwd' },
    estimated_cost: { usd_cents: 1, tool_calls: 1 },
  })
  out(
    '5. Blocked path traversal',
    traversalRes.allowed ? 'UNEXPECTED_ALLOW' : 'DENY',
    `reason=${traversalRes.reason_code} receipt=#${traversalRes.receipt.sequence}`,
  )

  // 5. Blocked .env access
  const envRes = await gateway.executeAction({
    grant_id: childGrant.grant_id,
    verb: 'read_file',
    resource: 'src/.env',
    params: { path: 'src/.env' },
    estimated_cost: { usd_cents: 1, tool_calls: 1 },
  })
  out(
    '6. Blocked .env secret read',
    envRes.allowed ? 'UNEXPECTED_ALLOW' : 'DENY',
    `reason=${envRes.reason_code} receipt=#${envRes.receipt.sequence}`,
  )

  // 6. Blocked budget overspend
  const overspendRes = await gateway.executeAction({
    grant_id: childGrant.grant_id,
    verb: 'read_file',
    resource: 'src/hello.txt',
    params: { path: 'src/hello.txt' },
    estimated_cost: { usd_cents: 99, tool_calls: 1 },
  })
  out(
    '7. Blocked budget overspend',
    overspendRes.allowed ? 'UNEXPECTED_ALLOW' : 'DENY',
    `reason=${overspendRes.reason_code} receipt=#${overspendRes.receipt.sequence}`,
  )

  // 7. Parameter-tampered approval rejected
  const approvedParams = { method: 'POST', payload: { amount_cents: 10 } }
  const approval = createSignedApprovalToken(
    {
      grant_id: childGrant.grant_id,
      verb: 'request_external_access',
      resource: 'https://api.example.com/v1/status',
      params: approvedParams,
      approver_id: 'human_reviewer',
      approver_public_key: approverKeys.public_key,
      issued_at: new Date(Date.now() - 1_000).toISOString(),
      expires_at: new Date(Date.now() + 30_000).toISOString(),
    },
    approverKeys.private_key,
  )

  const tamperedApprovalRes = await gateway.executeAction({
    grant_id: childGrant.grant_id,
    verb: 'request_external_access',
    resource: 'https://api.example.com/v1/status',
    params: { method: 'POST', payload: { amount_cents: 99999 } },
    estimated_cost: { usd_cents: 5, tool_calls: 1 },
    approval,
  })
  out(
    '8. Rejected tampered approval',
    tamperedApprovalRes.allowed ? 'UNEXPECTED_ALLOW' : 'DENY',
    `reason=${tamperedApprovalRes.reason_code} receipt=#${tamperedApprovalRes.receipt.sequence}`,
  )

  // 8. Valid parameter-bound approval allowed
  const validApprovalRes = await gateway.executeAction({
    grant_id: childGrant.grant_id,
    verb: 'request_external_access',
    resource: 'https://api.example.com/v1/status',
    params: approvedParams,
    estimated_cost: { usd_cents: 5, tool_calls: 1 },
    approval,
  })
  out(
    '9. Allowed valid approval',
    validApprovalRes.allowed ? 'ALLOW' : 'DENY',
    `reason=${validApprovalRes.reason_code} receipt=#${validApprovalRes.receipt.sequence}`,
  )

  // 9. Transitive revocation of parent immediately blocks child
  gateway.revokeGrant(rootGrant.grant_id, 'operator_root', 'task_complete')
  const postRevokeRes = await gateway.executeAction({
    grant_id: childGrant.grant_id,
    verb: 'read_file',
    resource: 'src/hello.txt',
    params: { path: 'src/hello.txt' },
    estimated_cost: { usd_cents: 1, tool_calls: 1 },
  })
  out(
    '10. Transitive revocation blocks child',
    postRevokeRes.allowed ? 'UNEXPECTED_ALLOW' : 'DENY',
    `reason=${postRevokeRes.reason_code} receipt=#${postRevokeRes.receipt.sequence}`,
  )

  // 10. Conservation + receipt chain verification
  gateway.ledger.assertConservation()
  const records = readReceiptsFromJsonl(receiptLogPath)
  const verification = verifyReceiptChain(records, gatewayKeys.public_key)
  out(
    '11. Budget conservation & receipt chain',
    verification.valid ? 'VERIFIED' : 'FAILED',
    `receipts=${verification.checked} log=${receiptLogPath}`,
  )

  if (
    !readRes.allowed ||
    !writeRes.allowed ||
    traversalRes.allowed ||
    envRes.allowed ||
    overspendRes.allowed ||
    tamperedApprovalRes.allowed ||
    !validApprovalRes.allowed ||
    postRevokeRes.allowed ||
    !verification.valid
  ) {
    throw new Error('Demo invariant assertion failed')
  }
}

function runKeygen(args: string[]): void {
  const pair = generateEd25519KeyPair()
  const outIdx = args.indexOf('--out')
  if (outIdx !== -1 && args[outIdx + 1]) {
    const dir = path.resolve(args[outIdx + 1])
    mkdirSync(dir, { recursive: true })
    const pubPath = path.join(dir, 'public.key')
    const privPath = path.join(dir, 'private.key')
    writeFileSync(pubPath, `${pair.public_key}\n`, 'utf8')
    writeFileSync(privPath, `${pair.private_key}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    })
    process.stdout.write(
      `${JSON.stringify({ public_key_path: pubPath, private_key_path: privPath, public_key: pair.public_key }, null, 2)}\n`,
    )
    return
  }
  process.stdout.write(`${JSON.stringify(pair, null, 2)}\n`)
}

function runVerifyLog(args: string[]): void {
  const filePath = args[0]
  if (!filePath) {
    process.stderr.write('Missing receipt log file path\n')
    process.exit(1)
  }
  let publicKey: string | undefined
  const pkIdx = args.indexOf('--public-key')
  if (pkIdx !== -1 && args[pkIdx + 1]) {
    publicKey = args[pkIdx + 1]
  }
  if (!publicKey) {
    process.stderr.write(
      'Missing required --public-key <base64> option (silent TOFU verification is disabled)\n',
    )
    process.exit(1)
  }
  const records = readReceiptsFromJsonl(path.resolve(filePath))
  const result = verifyReceiptChain(records, publicKey)
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  if (!result.valid) {
    process.exit(1)
  }
}

function runMcp(args: string[]): void {
  const separator = args.indexOf('--')
  const flagArgs = separator === -1 ? args : args.slice(0, separator)
  const downstream = separator === -1 ? [] : args.slice(separator + 1)

  const readFlag = (name: string): string | undefined => {
    const idx = flagArgs.indexOf(name)
    return idx !== -1 ? flagArgs[idx + 1] : undefined
  }

  const grantPath = readFlag('--grant')
  if (!grantPath) {
    process.stderr.write('Missing required --grant <grant.json> option\n')
    process.exit(1)
  }
  const rootKey = readFlag('--root-key')
  if (!rootKey) {
    process.stderr.write(
      'Missing required --root-key <base64> option (cannot trust grant self-declared issuer key)\n',
    )
    process.exit(1)
  }
  if (downstream.length === 0) {
    process.stderr.write('Missing downstream MCP server command after --\n')
    process.exit(1)
  }

  const grant = JSON.parse(
    readFileSync(path.resolve(grantPath), 'utf8'),
  ) as CapabilityGrant
  const workspaceRoot = path.resolve(readFlag('--workspace') ?? process.cwd())
  const receiptLogPath = readFlag('--log')
    ? path.resolve(readFlag('--log') as string)
    : null
  const stateFilePath = readFlag('--state')
    ? path.resolve(readFlag('--state') as string)
    : null
  const approverKey = readFlag('--approver-key')
  const gatewayKeyPath = readFlag('--gateway-key')
  const pinnedToolsDigest = readFlag('--pinned-tools-digest')

  const gatewayKeys = gatewayKeyPath
    ? loadKeyPairFromPath(gatewayKeyPath)
    : generateEd25519KeyPair()

  const gateway = new SeamGateway({
    workspaceRoot,
    gatewayKeyPair: gatewayKeys,
    trustedRootPublicKeys: [rootKey],
    trustedApproverPublicKeys: approverKey ? [approverKey] : [],
    receiptLogPath,
    stateFilePath,
  })

  const existingGrant = gateway.getGrant(grant.grant_id)
  if (!existingGrant) {
    const reg = gateway.registerGrant(grant)
    if (!reg.ok) {
      process.stderr.write(
        `Failed to register grant (${reg.reason_code}): ${reg.reason_detail}\n`,
      )
      process.exit(1)
    }
  } else if (existingGrant.signature !== grant.signature) {
    process.stderr.write(
      `Persisted grant ${grant.grant_id} does not match provided grant file\n`,
    )
    process.exit(1)
  }

  const proxy = new McpStdioProxy({
    gateway,
    grantId: grant.grant_id,
    command: downstream[0],
    args: downstream.slice(1),
    pinnedToolsDigest,
  })
  proxy.start()
}

async function main(): Promise<void> {
  const [, , command, ...rest] = process.argv
  if (!command || command === '--help' || command === '-h') {
    printUsage()
    return
  }

  if (command === 'demo') {
    await runDemo()
    return
  }
  if (command === 'keygen') {
    runKeygen(rest)
    return
  }
  if (command === 'verify-log') {
    runVerifyLog(rest)
    return
  }
  if (command === 'mcp') {
    runMcp(rest)
    return
  }

  process.stderr.write(`Unknown command: ${command}\n`)
  printUsage()
  process.exit(1)
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))

if (isEntrypoint) {
  main().catch(error => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`)
    process.exit(1)
  })
}
