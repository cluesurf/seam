import { execFileSync } from 'node:child_process'
import {
  closeSync,
  constants as fsConstants,
  fstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import { digestParams } from './crypto.ts'
import type { ToolContext, ToolExecutionResult, ToolHandler } from './types.ts'

const MAX_READ_BYTES = 1024 * 1024 // 1 MiB safety cap
const MAX_WRITE_BYTES = 1024 * 1024 // 1 MiB safety cap

function isSensitiveSegmentOrPath(rawOrRelative: string): boolean {
  const segments = rawOrRelative
    .split(/[\\/]+/)
    .filter(segment => segment.length > 0)
  for (let i = 0; i < segments.length; i += 1) {
    const segment = segments[i]
    const lower = segment.toLowerCase()
    if (
      /^\.env/i.test(segment) ||
      lower === '.npmrc' ||
      lower === '.netrc' ||
      lower.endsWith('.key') ||
      lower.endsWith('.pem') ||
      lower === 'id_rsa' ||
      lower === 'id_ed25519'
    ) {
      return true
    }
    if (lower === '.git' && segments[i + 1]?.toLowerCase() === 'config') {
      return true
    }
  }
  return false
}

function assertInsideWorkspace(workspaceRoot: string, resolvedPath: string): void {
  const relative = path.relative(workspaceRoot, resolvedPath)
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('Defense-in-depth check failed: path escapes workspace root')
  }
  if (isSensitiveSegmentOrPath(relative)) {
    throw new Error('Defense-in-depth check failed: sensitive file access is forbidden')
  }
}

function readFileNoFollow(
  filePath: string,
  maxBytes: number,
): { content: string; bytes: number } {
  const noFollow = fsConstants.O_NOFOLLOW ?? 0
  const fd = openSync(filePath, fsConstants.O_RDONLY | noFollow)
  try {
    const stats = fstatSync(fd)
    if (!stats.isFile()) {
      throw new Error(`Target is not a regular file: ${filePath}`)
    }
    if (stats.size > maxBytes) {
      throw new Error(`File exceeds maximum readable size of ${maxBytes} bytes`)
    }
    const buf = readFileSync(fd)
    if (buf.length > maxBytes) {
      throw new Error(`File exceeds maximum readable size of ${maxBytes} bytes`)
    }
    return {
      content: buf.toString('utf8'),
      bytes: buf.length,
    }
  } finally {
    closeSync(fd)
  }
}

function assertRegularFileWithinLimitNoFollow(
  filePath: string,
  maxBytes: number,
): void {
  const noFollow = fsConstants.O_NOFOLLOW ?? 0
  const fd = openSync(filePath, fsConstants.O_RDONLY | noFollow)
  try {
    const stats = fstatSync(fd)
    if (!stats.isFile()) {
      throw new Error(`Target is not a regular file: ${filePath}`)
    }
    if (stats.size > maxBytes) {
      throw new Error(`File exceeds maximum readable size of ${maxBytes} bytes`)
    }
  } finally {
    closeSync(fd)
  }
}

function writeFileNoFollow(filePath: string, content: string): number {
  const noFollow = fsConstants.O_NOFOLLOW ?? 0
  const flags =
    fsConstants.O_WRONLY | fsConstants.O_CREAT | fsConstants.O_TRUNC | noFollow
  const fd = openSync(filePath, flags, 0o600)
  try {
    const stats = fstatSync(fd)
    if (!stats.isFile()) {
      throw new Error(`Target is not a regular file: ${filePath}`)
    }
    const buf = Buffer.from(content, 'utf8')
    writeFileSync(fd, buf)
    return buf.length
  } finally {
    closeSync(fd)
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
    const { content, bytes } = readFileNoFollow(
      ctx.resolvedResource,
      MAX_READ_BYTES,
    )
    return {
      output: {
        path: path.relative(ctx.workspaceRoot, ctx.resolvedResource),
        bytes,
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
    const parentDir = path.dirname(ctx.resolvedResource)
    mkdirSync(parentDir, { recursive: true })
    const realParentDir = realpathSync(parentDir)
    assertInsideWorkspace(ctx.workspaceRoot, realParentDir)
    const safeTarget = path.join(realParentDir, path.basename(ctx.resolvedResource))
    assertInsideWorkspace(ctx.workspaceRoot, safeTarget)
    const writtenBytes = writeFileNoFollow(safeTarget, content)
    return {
      output: {
        path: path.relative(ctx.workspaceRoot, safeTarget),
        bytes_written: writtenBytes,
      },
      actualCost: {
        tool_calls: 1,
        bytes_written: writtenBytes,
      },
    }
  }

  const runTestTool: ToolHandler = (ctx: ToolContext): ToolExecutionResult => {
    assertInsideWorkspace(ctx.workspaceRoot, ctx.resolvedResource)
    assertRegularFileWithinLimitNoFollow(ctx.resolvedResource, MAX_READ_BYTES)
    const ext = path.extname(ctx.resolvedResource).toLowerCase()
    const started = Date.now()
    if (ext === '.json') {
      const { content } = readFileNoFollow(ctx.resolvedResource, MAX_READ_BYTES)
      JSON.parse(content)
    } else if (ext === '.js' || ext === '.mjs' || ext === '.cjs') {
      execFileSync(process.execPath, ['--check', ctx.resolvedResource], {
        timeout: 5000,
        stdio: 'pipe',
        cwd: ctx.workspaceRoot,
        env: {},
      })
    } else {
      // Deterministic read/syntax verification for text/ts files without shell invocation.
      const { content } = readFileNoFollow(ctx.resolvedResource, MAX_READ_BYTES)
      if (content.length === 0) {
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
