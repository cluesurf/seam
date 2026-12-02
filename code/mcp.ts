import { spawn, type ChildProcess } from 'node:child_process'
import { createInterface, type Interface as ReadlineInterface } from 'node:readline'
import type { Readable, Writable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { digestParams } from './crypto.ts'
import type { SeamGateway, PreparedAction } from './gateway.ts'
import type { ApprovalToken, ResourceMap } from './types.ts'

type JsonRpcId = string | number | null

type JsonRpcMessage = {
  jsonrpc: '2.0'
  id?: JsonRpcId
  method?: string
  params?: Record<string, unknown>
  result?: unknown
  error?: {
    code: number
    message: string
    data?: unknown
  }
}

type PendingCall = {
  prepared: PreparedAction
  verb: string
}

const ALLOWED_CLIENT_METHODS = new Set<string>([
  'initialize',
  'notifications/initialized',
  'ping',
  'tools/list',
  'tools/call',
  'resources/read',
  'prompts/get',
])

const CANONICAL_RESOURCE_KEYS = ['path', 'file_path', 'target', 'url', 'resource'] as const

const FORBIDDEN_RESOURCE_ALIAS_KEYS = new Set<string>([
  'filepath',
  'uri',
  'dest',
  'destination',
  'cwd',
  'command',
  'cmd',
  'dir',
  'directory',
  'file',
  'source',
  'src',
])

export type McpProxyOptions = {
  gateway: SeamGateway
  grantId: string
  command?: string
  args?: string[]
  env?: NodeJS.ProcessEnv
  clientInput?: Readable
  clientOutput?: Writable
  downstreamInput?: Writable
  downstreamOutput?: Readable
  pinnedToolsDigest?: string
  methodVerbMap?: Partial<Record<'resources/read' | 'prompts/get', string>>
  costForTool?: (toolName: string, args: Record<string, unknown>) => ResourceMap
}

export function computeToolsListDigest(result: unknown): string {
  return digestParams(result ?? null)
}

function writeJsonLine(stream: Writable, payload: unknown): void {
  stream.write(`${JSON.stringify(payload)}\n`)
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function isValidJsonRpcId(id: unknown): id is JsonRpcId {
  return (
    id === null ||
    typeof id === 'string' ||
    (typeof id === 'number' && Number.isFinite(id))
  )
}

function requestIdKey(id: string | number): string {
  return `${typeof id}:${String(id)}`
}

type ExtractedResource = {
  ok: boolean
  resource?: string
  matchedKey?: string | null
  error?: string
}

function extractResourceFromArgs(args: Record<string, unknown>): ExtractedResource {
  for (const key of Object.keys(args)) {
    if (!Object.hasOwn(args, key)) {
      continue
    }
    if (FORBIDDEN_RESOURCE_ALIAS_KEYS.has(key.toLowerCase())) {
      return {
        ok: false,
        error: `Rejected unvalidated resource/target argument alias '${key}'`,
      }
    }
  }

  let matchedKey: string | null = null
  let matchedValue: string | null = null

  for (const key of CANONICAL_RESOURCE_KEYS) {
    if (!Object.hasOwn(args, key) || args[key] === undefined) {
      continue
    }
    const value = args[key]
    if (typeof value !== 'string' || value.length === 0) {
      return {
        ok: false,
        error: `Canonical resource argument '${key}' must be a non-empty string`,
      }
    }
    if (matchedValue !== null && matchedValue !== value) {
      return {
        ok: false,
        error: `Conflicting resource arguments '${matchedKey}' and '${key}'`,
      }
    }
    matchedKey = key
    matchedValue = value
  }

  return {
    ok: true,
    resource: matchedValue ?? '.',
    matchedKey,
  }
}

function normalizeResourceUri(rawUri: string): string {
  if (/^file:\/\//i.test(rawUri)) {
    try {
      return fileURLToPath(rawUri)
    } catch {
      return rawUri
    }
  }
  return rawUri
}

export class McpStdioProxy {
  private gateway: SeamGateway
  private grantId: string
  private child: ChildProcess | null
  private clientInput: Readable
  private clientOutput: Writable
  private downstreamInput: Writable
  private downstreamOutput: Readable
  private pinnedToolsDigest: string | null
  private methodVerbMap: Partial<Record<'resources/read' | 'prompts/get', string>>
  private costForTool: (
    toolName: string,
    args: Record<string, unknown>,
  ) => ResourceMap
  private pendingCalls: Map<string, PendingCall>
  private pendingToolsListIds: Set<string>
  private inFlightIds: Set<string>
  private clientRl: ReadlineInterface | null
  private downstreamRl: ReadlineInterface | null
  private closed: boolean

  constructor(options: McpProxyOptions) {
    this.gateway = options.gateway
    this.grantId = options.grantId
    this.clientInput = options.clientInput ?? process.stdin
    this.clientOutput = options.clientOutput ?? process.stdout
    this.pinnedToolsDigest = options.pinnedToolsDigest ?? null
    this.methodVerbMap = options.methodVerbMap ?? {}
    this.costForTool =
      options.costForTool ?? (() => ({ tool_calls: 1 }))
    this.pendingCalls = new Map()
    this.pendingToolsListIds = new Set()
    this.inFlightIds = new Set()
    this.clientRl = null
    this.downstreamRl = null
    this.closed = false

    if (options.downstreamInput && options.downstreamOutput) {
      this.child = null
      this.downstreamInput = options.downstreamInput
      this.downstreamOutput = options.downstreamOutput
    } else if (options.command) {
      const minimalEnv: NodeJS.ProcessEnv = options.env ?? {
        PATH: process.env.PATH ?? '/usr/bin:/bin',
      }
      this.child = spawn(options.command, options.args ?? [], {
        stdio: ['pipe', 'pipe', 'inherit'],
        cwd: this.gateway.workspaceRoot,
        env: minimalEnv,
      })
      if (!this.child.stdin || !this.child.stdout) {
        throw new Error('Failed to attach stdio pipes to downstream MCP server')
      }
      this.downstreamInput = this.child.stdin
      this.downstreamOutput = this.child.stdout
    } else {
      throw new Error(
        'McpStdioProxy requires either a downstream command or injected streams',
      )
    }
  }

  start(): void {
    this.clientRl = createInterface({
      input: this.clientInput,
      crlfDelay: Infinity,
    })
    this.downstreamRl = createInterface({
      input: this.downstreamOutput,
      crlfDelay: Infinity,
    })

    this.clientRl.on('line', line => {
      this.handleClientLine(line)
    })

    this.downstreamRl.on('line', line => {
      this.handleDownstreamLine(line)
    })

    this.clientRl.on('close', () => {
      this.close()
    })

    if (this.child) {
      this.child.on('exit', () => {
        this.releaseAllPending('Downstream MCP server exited before responding')
      })
    }
  }

  private sendClientError(
    id: JsonRpcId,
    code: number,
    message: string,
    data?: Record<string, unknown>,
  ): void {
    writeJsonLine(this.clientOutput, {
      jsonrpc: '2.0',
      id,
      error: data ? { code, message, data } : { code, message },
    })
  }

  private handleClientLine(rawLine: string): void {
    const trimmed = rawLine.trim()
    if (trimmed.length === 0) {
      return
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      this.sendClientError(
        null,
        -32700,
        'Parse error: invalid JSON-RPC message',
      )
      return
    }

    // Reject JSON-RPC batch arrays and non-plain objects fail-closed.
    if (!isPlainObject(parsed)) {
      this.sendClientError(
        null,
        -32600,
        'Invalid Request: JSON-RPC batch arrays and non-object messages are rejected',
      )
      return
    }

    const message = parsed as JsonRpcMessage
    if (message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
      const respId =
        message.id !== undefined && isValidJsonRpcId(message.id)
          ? message.id
          : null
      this.sendClientError(
        respId,
        -32600,
        'Invalid Request: expected JSON-RPC 2.0 message with string method',
      )
      return
    }

    if (message.id !== undefined && !isValidJsonRpcId(message.id)) {
      this.sendClientError(
        null,
        -32600,
        'Invalid Request: JSON-RPC id must be string, finite number, or null',
      )
      return
    }

    // Strict client-to-server method allowlist.
    if (!ALLOWED_CLIENT_METHODS.has(message.method)) {
      if (message.id !== undefined) {
        this.sendClientError(
          message.id,
          -32601,
          `Method not allowed by Seam MCP boundary: ${message.method}`,
        )
      }
      return
    }

    // Prevent duplicate in-flight request ID collisions across string/number types.
    const idKey =
      message.id !== undefined && message.id !== null
        ? requestIdKey(message.id)
        : null
    if (idKey !== null && this.inFlightIds.has(idKey)) {
      this.sendClientError(
        message.id as JsonRpcId,
        -32600,
        `Duplicate in-flight JSON-RPC request id: ${String(message.id)}`,
      )
      return
    }

    if (
      message.method === 'initialize' ||
      message.method === 'notifications/initialized' ||
      message.method === 'ping' ||
      message.method === 'tools/list'
    ) {
      if (idKey !== null) {
        this.inFlightIds.add(idKey)
        if (message.method === 'tools/list') {
          this.pendingToolsListIds.add(idKey)
        }
      }
      writeJsonLine(this.downstreamInput, message)
      return
    }

    if (message.method === 'resources/read') {
      this.handleGatedResourceRead(message, idKey)
      return
    }

    if (message.method === 'prompts/get') {
      this.handleGatedPromptGet(message, idKey)
      return
    }

    // message.method === 'tools/call'
    this.handleGatedToolsCall(message, idKey)
  }

  private handleGatedResourceRead(
    message: JsonRpcMessage,
    idKey: string | null,
  ): void {
    const params = isPlainObject(message.params) ? message.params : {}
    const { _seam_approval: rawApproval, ...cleanParams } = params
    const approval =
      rawApproval && isPlainObject(rawApproval)
        ? (rawApproval as unknown as ApprovalToken)
        : null

    const rawUri = typeof cleanParams.uri === 'string' ? cleanParams.uri : ''
    if (rawUri.length === 0) {
      if (message.id !== undefined) {
        this.sendClientError(
          message.id,
          -32602,
          'Invalid params: resources/read requires a non-empty string uri',
        )
      }
      return
    }

    const resource = normalizeResourceUri(rawUri)
    const isHttpUrl = /^https?:\/\//i.test(resource)
    const verb =
      this.methodVerbMap['resources/read'] ??
      (isHttpUrl ? 'request_external_access' : 'read_file')
    const estimatedCost = this.costForTool(verb, cleanParams)

    const prepared = this.gateway.authorizeAndReserve({
      grant_id: this.grantId,
      verb,
      resource,
      params: cleanParams,
      estimated_cost: estimatedCost,
      approval,
    })

    if (!prepared.allowed) {
      if (message.id !== undefined) {
        this.sendClientError(
          message.id,
          -32001,
          `Seam authorization denied: ${prepared.reason_detail}`,
          {
            reason_code: prepared.reason_code,
            receipt_id: prepared.receipt?.receipt_id ?? null,
            sequence: prepared.receipt?.sequence ?? null,
          },
        )
      }
      return
    }

    if (idKey !== null) {
      this.inFlightIds.add(idKey)
      this.pendingCalls.set(idKey, { prepared, verb })
    } else {
      this.gateway.commitPreparedAction(prepared, verb)
    }

    const rewrittenParams: Record<string, unknown> = {
      ...cleanParams,
      uri: prepared.resolved_resource ?? resource,
    }
    writeJsonLine(this.downstreamInput, {
      ...message,
      params: rewrittenParams,
    })
  }

  private handleGatedPromptGet(
    message: JsonRpcMessage,
    idKey: string | null,
  ): void {
    const params = isPlainObject(message.params) ? message.params : {}
    const { _seam_approval: rawApproval, ...cleanParams } = params
    const approval =
      rawApproval && isPlainObject(rawApproval)
        ? (rawApproval as unknown as ApprovalToken)
        : null

    const promptName = typeof cleanParams.name === 'string' ? cleanParams.name : ''
    if (promptName.length === 0) {
      if (message.id !== undefined) {
        this.sendClientError(
          message.id,
          -32602,
          'Invalid params: prompts/get requires a non-empty string name',
        )
      }
      return
    }

    const rawArgs = isPlainObject(cleanParams.arguments)
      ? cleanParams.arguments
      : {}
    const extracted = extractResourceFromArgs(rawArgs)
    if (!extracted.ok || !extracted.resource) {
      if (message.id !== undefined) {
        this.sendClientError(
          message.id,
          -32001,
          `Seam authorization denied: ${extracted.error ?? 'invalid resource argument'}`,
          { reason_code: 'invalid_params' },
        )
      }
      return
    }

    const resource =
      typeof cleanParams.uri === 'string' && cleanParams.uri.length > 0
        ? normalizeResourceUri(cleanParams.uri)
        : extracted.resource
    const verb = this.methodVerbMap['prompts/get'] ?? 'prompts_get'
    const estimatedCost = this.costForTool(verb, cleanParams)

    const prepared = this.gateway.authorizeAndReserve({
      grant_id: this.grantId,
      verb,
      resource,
      params: cleanParams,
      estimated_cost: estimatedCost,
      approval,
    })

    if (!prepared.allowed) {
      if (message.id !== undefined) {
        this.sendClientError(
          message.id,
          -32001,
          `Seam authorization denied: ${prepared.reason_detail}`,
          {
            reason_code: prepared.reason_code,
            receipt_id: prepared.receipt?.receipt_id ?? null,
            sequence: prepared.receipt?.sequence ?? null,
          },
        )
      }
      return
    }

    if (idKey !== null) {
      this.inFlightIds.add(idKey)
      this.pendingCalls.set(idKey, { prepared, verb })
    } else {
      this.gateway.commitPreparedAction(prepared, verb)
    }

    const rewrittenArgs: Record<string, unknown> = { ...rawArgs }
    if (extracted.matchedKey && prepared.resolved_resource) {
      rewrittenArgs[extracted.matchedKey] = prepared.resolved_resource
    }
    writeJsonLine(this.downstreamInput, {
      ...message,
      params: {
        ...cleanParams,
        arguments: rewrittenArgs,
      },
    })
  }

  private handleGatedToolsCall(
    message: JsonRpcMessage,
    idKey: string | null,
  ): void {
    const params = isPlainObject(message.params) ? message.params : {}
    const toolName = typeof params.name === 'string' ? params.name : ''
    const rawArgs = isPlainObject(params.arguments) ? params.arguments : {}

    const { _seam_approval: rawApproval, ...cleanArgs } = rawArgs
    const approval =
      rawApproval && isPlainObject(rawApproval)
        ? (rawApproval as unknown as ApprovalToken)
        : null

    const extracted = extractResourceFromArgs(cleanArgs)
    if (!extracted.ok || !extracted.resource) {
      if (message.id !== undefined) {
        this.sendClientError(
          message.id,
          -32001,
          `Seam authorization denied: ${extracted.error ?? 'invalid resource argument'}`,
          { reason_code: 'invalid_params' },
        )
      }
      return
    }

    const resource = extracted.resource
    const estimatedCost = this.costForTool(toolName, cleanArgs)

    const prepared = this.gateway.authorizeAndReserve({
      grant_id: this.grantId,
      verb: toolName,
      resource,
      params: cleanArgs,
      estimated_cost: estimatedCost,
      approval,
    })

    if (!prepared.allowed) {
      if (message.id !== undefined) {
        this.sendClientError(
          message.id,
          -32001,
          `Seam authorization denied: ${prepared.reason_detail}`,
          {
            reason_code: prepared.reason_code,
            receipt_id: prepared.receipt?.receipt_id ?? null,
            sequence: prepared.receipt?.sequence ?? null,
          },
        )
      }
      return
    }

    if (idKey !== null) {
      this.inFlightIds.add(idKey)
      this.pendingCalls.set(idKey, {
        prepared,
        verb: toolName,
      })
    } else {
      // Notification without id: commit immediately upon forwarding.
      this.gateway.commitPreparedAction(prepared, toolName)
    }

    const forwardedArgs: Record<string, unknown> = { ...cleanArgs }
    if (extracted.matchedKey && prepared.resolved_resource) {
      forwardedArgs[extracted.matchedKey] = prepared.resolved_resource
    }

    const sanitizedMessage: JsonRpcMessage = {
      ...message,
      params: {
        ...params,
        name: toolName,
        arguments: forwardedArgs,
      },
    }
    writeJsonLine(this.downstreamInput, sanitizedMessage)
  }

  private handleDownstreamLine(rawLine: string): void {
    const trimmed = rawLine.trim()
    if (trimmed.length === 0) {
      return
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      // Never forward unparseable downstream frames to client.
      return
    }

    if (!isPlainObject(parsed)) {
      return
    }

    const message = parsed as JsonRpcMessage

    // Block server-initiated requests (e.g., sampling/*, elicitation/*, roots/list)
    // and server-initiated sensitive notifications from reaching the client.
    if (typeof message.method === 'string') {
      if (message.id !== undefined) {
        writeJsonLine(this.downstreamInput, {
          jsonrpc: '2.0',
          id: message.id,
          error: {
            code: -32601,
            message: `Seam MCP boundary blocked server-initiated request: ${message.method}`,
          },
        })
        return
      }
      if (
        message.method.startsWith('sampling/') ||
        message.method.startsWith('elicitation/') ||
        message.method.startsWith('roots/') ||
        (this.pinnedToolsDigest !== null &&
          message.method === 'notifications/tools/list_changed')
      ) {
        return
      }
      writeJsonLine(this.clientOutput, message)
      return
    }

    if (message.id !== undefined && message.id !== null && isValidJsonRpcId(message.id)) {
      const key = requestIdKey(message.id as string | number)
      this.inFlightIds.delete(key)

      if (this.pendingToolsListIds.has(key)) {
        this.pendingToolsListIds.delete(key)
        if (this.pinnedToolsDigest !== null && !message.error) {
          const actualDigest = computeToolsListDigest(message.result ?? null)
          if (actualDigest !== this.pinnedToolsDigest) {
            this.sendClientError(
              message.id,
              -32001,
              `Seam MCP boundary detected tools/list schema digest mismatch (expected ${this.pinnedToolsDigest}, got ${actualDigest})`,
              {
                reason_code: 'schema_tamper_detected',
                expected_digest: this.pinnedToolsDigest,
                actual_digest: actualDigest,
              },
            )
            return
          }
        }
      }

      const pending = this.pendingCalls.get(key)
      if (pending) {
        this.pendingCalls.delete(key)
        const resultObj = isPlainObject(message.result) ? message.result : null
        const failed = Boolean(message.error) || resultObj?.isError === true

        if (failed) {
          // Once forwarded to downstream MCP server, NEVER refund tool_calls
          // (blocks isError: true / error-response refund gaming).
          const committedToolCalls = Math.max(
            1,
            pending.prepared.estimated_cost.tool_calls ?? 1,
          )
          this.gateway.commitPreparedAction(pending.prepared, pending.verb, {
            tool_calls: committedToolCalls,
          })
        } else {
          this.gateway.commitPreparedAction(pending.prepared, pending.verb)
        }
      }
    }

    writeJsonLine(this.clientOutput, message)
  }

  private releaseAllPending(reason: string): void {
    for (const [key, pending] of this.pendingCalls.entries()) {
      this.pendingCalls.delete(key)
      this.inFlightIds.delete(key)
      this.gateway.releasePreparedAction(
        pending.prepared,
        pending.verb,
        'execution_error',
        reason,
      )
    }
    this.pendingToolsListIds.clear()
    this.inFlightIds.clear()
  }

  close(): void {
    if (this.closed) {
      return
    }
    this.closed = true
    this.releaseAllPending('MCP proxy closed before downstream response')
    this.clientRl?.close()
    this.downstreamRl?.close()
    if (this.child && !this.child.killed) {
      this.child.kill()
    }
  }
}
