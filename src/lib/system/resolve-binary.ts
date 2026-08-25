import { access as accessAsync, constants } from 'node:fs/promises';
import {
  ProcessExitError,
  ProcessNotFoundError,
  runProcess as runProcessDefault,
} from './run-process.ts';

export interface BinarySpec {
  readonly name: string;
  readonly envVar: string;
  readonly overridePath: string | undefined;
  readonly repoUrl: string;
}

export interface ResolveBinaryDeps {
  readonly access: (path: string) => Promise<void>;
  readonly runProcess: typeof runProcessDefault;
}

const defaultDeps: ResolveBinaryDeps = {
  access: (path) => accessAsync(path, constants.X_OK),
  runProcess: runProcessDefault,
};

export class BinaryNotExecutableError extends Error {
  constructor(envVar: string, path: string) {
    super(`${envVar} points to "${path}" but it is not executable`);
    this.name = 'BinaryNotExecutableError';
  }
}

export class BinaryNotFoundError extends Error {
  constructor(name: string, envVar: string, repoUrl: string) {
    super(
      `${name} was not found on PATH and ${envVar} is not set. ` +
        `Install it manually, see ${repoUrl}`,
    );
    this.name = 'BinaryNotFoundError';
  }
}

export async function resolveBinary(
  spec: BinarySpec,
  deps: ResolveBinaryDeps = defaultDeps,
): Promise<string> {
  if (spec.overridePath !== undefined) {
    try {
      await deps.access(spec.overridePath);
    } catch {
      throw new BinaryNotExecutableError(spec.envVar, spec.overridePath);
    }
    return spec.overridePath;
  }

  const lookupCommand = process.platform === 'win32' ? 'where' : 'which';

  try {
    const result = await deps.runProcess(lookupCommand, {
      args: [spec.name],
      timeoutMs: 5000,
    });
    const firstLine = result.stdout.split(/\r?\n/)[0]?.trim();
    if (firstLine !== undefined && firstLine.length > 0) {
      return firstLine;
    }
  } catch (error) {
    if (
      !(error instanceof ProcessExitError) &&
      !(error instanceof ProcessNotFoundError)
    ) {
      throw error;
    }
  }

  throw new BinaryNotFoundError(spec.name, spec.envVar, spec.repoUrl);
}
