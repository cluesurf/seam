import { spawn, type ChildProcess } from 'node:child_process'
import { createInterface, type Interface as ReadlineInterface } from 'node:readline'
import type { Readable, Writable } from 'node:stream'
import type { KeelGateway, PreparedAction } from './gateway.ts'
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

export type McpProxyOptions = {
  gateway: KeelGateway
  grantId: string
  command?: string
  args?: string[]
  env?: NodeJS.ProcessEnv
  clientInput?: Readable
  clientOutput?: Writable
  downstreamInput?: Writable
  downstreamOutput?: Readable
  costForTool?: (toolName: string, args: Record<string, unknown>) => ResourceMap
}

function writeJsonLine(stream: Writable, payload: unknown): void {
  stream.write(`${JSON.stringify(payload)}\n`)
}

function extractResourceFromArgs(args: Record<string, unknown>): string {
  const candidates = ['path', 'file_path', 'target', 'url', 'resource']
  for (const key of candidates) {
    const value = args[key]
    if (typeof value === 'string' && value.length > 0) {
      return value
    }
  }
  return '.'
}

export class McpStdioProxy {
  private gateway: KeelGateway
  private grantId: string
  private child: ChildProcess | null
  private clientInput: Readable
  private clientOutput: Writable
  private downstreamInput: Writable
  private downstreamOutput: Readable
  private costForTool: (
    toolName: string,
    args: Record<string, unknown>,
  ) => ResourceMap
  private pendingCalls: Map<string, PendingCall>
  private clientRl: ReadlineInterface | null
  private downstreamRl: ReadlineInterface | null
  private closed: boolean

  constructor(options: McpProxyOptions) {
    this.gateway = options.gateway
    this.grantId = options.grantId
    this.clientInput = options.clientInput ?? process.stdin
    this.clientOutput = options.clientOutput ?? process.stdout
    this.costForTool =
      options.costForTool ?? (() => ({ tool_calls: 1 }))
    this.pendingCalls = new Map()
    this.clientRl = null
    this.downstreamRl = null
    this.closed = false

    if (options.downstreamInput && options.downstreamOutput) {
      this.child = null
      this.downstreamInput = options.downstreamInput
      this.downstreamOutput = options.downstreamOutput
    } else if (options.command) {
      this.child = spawn(options.command, options.args ?? [], {
        stdio: ['pipe', 'pipe', 'inherit'],
        env: options.env ?? process.env,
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

  private handleClientLine(rawLine: string): void {
    const trimmed = rawLine.trim()
    if (trimmed.length === 0) {
      return
    }

    let message: JsonRpcMessage
    try {
      message = JSON.parse(trimmed) as JsonRpcMessage
    } catch {
      writeJsonLine(this.clientOutput, {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message: 'Parse error: invalid JSON-RPC message',
        },
      })
      return
    }

    if (message.method !== 'tools/call') {
      writeJsonLine(this.downstreamInput, message)
      return
    }

    const params = message.params ?? {}
    const toolName = typeof params.name === 'string' ? params.name : ''
    const rawArgs =
      params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
        ? (params.arguments as Record<string, unknown>)
        : {}

    const { _keel_approval: rawApproval, ...cleanArgs } = rawArgs
    const approval =
      rawApproval && typeof rawApproval === 'object'
        ? (rawApproval as ApprovalToken)
        : null

    const resource = extractResourceFromArgs(cleanArgs)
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
        writeJsonLine(this.clientOutput, {
          jsonrpc: '2.0',
          id: message.id,
          error: {
            code: -32001,
            message: `Keel authorization denied: ${prepared.reason_detail}`,
            data: {
              reason_code: prepared.reason_code,
              receipt_id: prepared.receipt?.receipt_id ?? null,
              sequence: prepared.receipt?.sequence ?? null,
            },
          },
        })
      }
      return
    }

    if (message.id !== undefined && message.id !== null) {
      this.pendingCalls.set(String(message.id), {
        prepared,
        verb: toolName,
      })
    } else {
      // Notification without id: commit immediately upon forwarding.
      this.gateway.commitPreparedAction(prepared, toolName)
    }

    const sanitizedMessage: JsonRpcMessage = {
      ...message,
      params: {
        ...params,
        name: toolName,
        arguments: cleanArgs,
      },
    }
    writeJsonLine(this.downstreamInput, sanitizedMessage)
  }

  private handleDownstreamLine(rawLine: string): void {
    const trimmed = rawLine.trim()
    if (trimmed.length === 0) {
      return
    }

    let message: JsonRpcMessage
    try {
      message = JSON.parse(trimmed) as JsonRpcMessage
    } catch {
      this.clientOutput.write(`${rawLine}\n`)
      return
    }

    if (message.id !== undefined && message.id !== null) {
      const key = String(message.id)
      const pending = this.pendingCalls.get(key)
      if (pending) {
        this.pendingCalls.delete(key)
        const resultObj =
          message.result && typeof message.result === 'object'
            ? (message.result as Record<string, unknown>)
            : null
        const failed = Boolean(message.error) || resultObj?.isError === true

        if (failed) {
          this.gateway.releasePreparedAction(
            pending.prepared,
            pending.verb,
            'execution_error',
            message.error?.message ?? 'Downstream MCP tool returned isError=true',
          )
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
      this.gateway.releasePreparedAction(
        pending.prepared,
        pending.verb,
        'execution_error',
        reason,
      )
    }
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
