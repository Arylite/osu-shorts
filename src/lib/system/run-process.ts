import { spawn, spawnSync } from 'node:child_process';

const DEFAULT_MAX_OUTPUT_BYTES = 10 * 1024 * 1024;

export interface RunProcessOptions {
  readonly args?: readonly string[];
  readonly cwd?: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly timeoutMs: number;
  readonly maxOutputBytes?: number;
}

export interface RunProcessResult {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number;
}

export class ProcessNotFoundError extends Error {
  readonly command: string;

  constructor(command: string) {
    super(`Binary not found: "${command}"`);
    this.name = 'ProcessNotFoundError';
    this.command = command;
  }
}

export class ProcessTimeoutError extends Error {
  readonly command: string;
  readonly timeoutMs: number;
  readonly pid: number | undefined;
  readonly stdout: string;
  readonly stderr: string;

  constructor(
    command: string,
    timeoutMs: number,
    pid: number | undefined,
    stdout: string,
    stderr: string,
  ) {
    super(`Process "${command}" timed out after ${timeoutMs}ms`);
    this.name = 'ProcessTimeoutError';
    this.command = command;
    this.timeoutMs = timeoutMs;
    this.pid = pid;
    this.stdout = stdout;
    this.stderr = stderr;
  }
}

export class ProcessExitError extends Error {
  readonly command: string;
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;

  constructor(
    command: string,
    exitCode: number,
    stdout: string,
    stderr: string,
  ) {
    super(`Process "${command}" exited with code ${exitCode}`);
    this.name = 'ProcessExitError';
    this.command = command;
    this.exitCode = exitCode;
    this.stdout = stdout;
    this.stderr = stderr;
  }
}

class BoundedBuffer {
  private readonly chunks: Buffer[] = [];
  private readonly limit: number;
  private size = 0;

  constructor(limit: number) {
    this.limit = limit;
  }

  push(chunk: Buffer): void {
    if (this.size >= this.limit) {
      return;
    }
    const remaining = this.limit - this.size;
    const slice =
      chunk.byteLength > remaining ? chunk.subarray(0, remaining) : chunk;
    this.chunks.push(slice);
    this.size += slice.byteLength;
  }

  toString(): string {
    return Buffer.concat(this.chunks).toString('utf8');
  }
}

function killProcessTree(pid: number): void {
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(pid), '/t', '/f']);
    return;
  }
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    // process group may already be gone
  }
}

export async function runProcess(
  command: string,
  options: RunProcessOptions,
): Promise<RunProcessResult> {
  const args = options.args ?? [];
  const maxOutputBytes = options.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES;

  return new Promise((resolve, reject) => {
    let settled = false;
    let timedOut = false;

    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      detached: process.platform !== 'win32',
    });

    const stdout = new BoundedBuffer(maxOutputBytes);
    const stderr = new BoundedBuffer(maxOutputBytes);

    child.stdout?.on('data', (chunk: Buffer) => stdout.push(chunk));
    child.stderr?.on('data', (chunk: Buffer) => stderr.push(chunk));

    const timer = setTimeout(() => {
      timedOut = true;
      if (child.pid !== undefined) {
        killProcessTree(child.pid);
      }
    }, options.timeoutMs);

    child.on('error', (error: NodeJS.ErrnoException) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      if (error.code === 'ENOENT') {
        reject(new ProcessNotFoundError(command));
        return;
      }
      reject(error);
    });

    child.on('close', (code) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);

      if (timedOut) {
        reject(
          new ProcessTimeoutError(
            command,
            options.timeoutMs,
            child.pid,
            stdout.toString(),
            stderr.toString(),
          ),
        );
        return;
      }

      if (code !== 0) {
        reject(
          new ProcessExitError(
            command,
            code ?? -1,
            stdout.toString(),
            stderr.toString(),
          ),
        );
        return;
      }

      resolve({
        stdout: stdout.toString(),
        stderr: stderr.toString(),
        exitCode: code,
      });
    });
  });
}
