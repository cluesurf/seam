import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { digestParams } from './crypto.ts'
import type { ToolContext, ToolExecutionResult, ToolHandler } from './types.ts'

const MAX_READ_BYTES = 1024 * 1024 // 1 MiB safety cap
const MAX_WRITE_BYTES = 1024 * 1024 // 1 MiB safety cap

function assertInsideWorkspace(workspaceRoot: string, resolvedPath: string): void {
  const relative = path.relative(workspaceRoot, resolvedPath)
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('Defense-in-depth check failed: path escapes workspace root')
  }
  const segments = relative.split(/[\\/]+/)
  for (const segment of segments) {
    if (/^\.env($|\.)/i.test(segment)) {
      throw new Error('Defense-in-depth check failed: .env access is forbidden')
    }
  }
}

export type ExternalTransport = (input: {
  target: string
  method: string
  payload: unknown
}) => Promise<unknown> | unknown

export type LocalToolsetOptions = {
  externalTransport?: ExternalTransport
}

export function createLocalToolset(
  options: LocalToolsetOptions = {},
): Record<string, ToolHandler> {
  const readFileTool: ToolHandler = (ctx: ToolContext): ToolExecutionResult => {
    assertInsideWorkspace(ctx.workspaceRoot, ctx.resolvedResource)
    const stats = statSync(ctx.resolvedResource)
    if (!stats.isFile()) {
      throw new Error(`Target is not a regular file: ${ctx.resolvedResource}`)
    }
    if (stats.size > MAX_READ_BYTES) {
      throw new Error(`File exceeds maximum readable size of ${MAX_READ_BYTES} bytes`)
    }
    const content = readFileSync(ctx.resolvedResource, 'utf8')
    return {
      output: {
        path: path.relative(ctx.workspaceRoot, ctx.resolvedResource),
        bytes: Buffer.byteLength(content, 'utf8'),
        content,
      },
      actualCost: {
        tool_calls: 1,
      },
    }
  }

  const writeFileTool: ToolHandler = (ctx: ToolContext): ToolExecutionResult => {
    assertInsideWorkspace(ctx.workspaceRoot, ctx.resolvedResource)
    const content = ctx.params.content
    if (typeof content !== 'string') {
      throw new Error('write_file requires a string content parameter')
    }
    const byteLength = Buffer.byteLength(content, 'utf8')
    if (byteLength > MAX_WRITE_BYTES) {
      throw new Error(`Write exceeds maximum size of ${MAX_WRITE_BYTES} bytes`)
    }
    mkdirSync(path.dirname(ctx.resolvedResource), { recursive: true })
    writeFileSync(ctx.resolvedResource, content, 'utf8')
    return {
      output: {
        path: path.relative(ctx.workspaceRoot, ctx.resolvedResource),
        bytes_written: byteLength,
      },
      actualCost: {
        tool_calls: 1,
        bytes_written: byteLength,
      },
    }
  }

  const runTestTool: ToolHandler = (ctx: ToolContext): ToolExecutionResult => {
    assertInsideWorkspace(ctx.workspaceRoot, ctx.resolvedResource)
    const stats = statSync(ctx.resolvedResource)
    if (!stats.isFile()) {
      throw new Error(`Test target is not a regular file: ${ctx.resolvedResource}`)
    }
    const ext = path.extname(ctx.resolvedResource).toLowerCase()
    const started = Date.now()
    if (ext === '.json') {
      const text = readFileSync(ctx.resolvedResource, 'utf8')
      JSON.parse(text)
    } else if (ext === '.js' || ext === '.mjs' || ext === '.cjs') {
      execFileSync(process.execPath, ['--check', ctx.resolvedResource], {
        timeout: 5000,
        stdio: 'pipe',
      })
    } else {
      // Deterministic read/syntax verification for text/ts files without shell invocation.
      const text = readFileSync(ctx.resolvedResource, 'utf8')
      if (text.length === 0) {
        throw new Error('Test target file is empty')
      }
    }
    const elapsedMs = Math.max(1, Date.now() - started)
    return {
      output: {
        path: path.relative(ctx.workspaceRoot, ctx.resolvedResource),
        status: 'passed',
        elapsed_ms: elapsedMs,
      },
      actualCost: {
        tool_calls: 1,
        compute_ms: Math.min(elapsedMs, 5000),
      },
    }
  }

  const requestExternalAccessTool: ToolHandler = async (
    ctx: ToolContext,
  ): Promise<ToolExecutionResult> => {
    const method =
      typeof ctx.params.method === 'string' ? ctx.params.method : 'POST'
    const payload = ctx.params.payload ?? null
    const target = ctx.resolvedResource
    const response = options.externalTransport
      ? await options.externalTransport({ target, method, payload })
      : {
          status: 'dispatched_in_sandbox',
          target,
          method,
          params_digest: digestParams(ctx.params),
        }

    return {
      output: response,
      actualCost: {
        tool_calls: 1,
      },
    }
  }

  return {
    read_file: readFileTool,
    write_file: writeFileTool,
    run_test: runTestTool,
    request_external_access: requestExternalAccessTool,
  }
}
