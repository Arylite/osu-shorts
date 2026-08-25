import { parse } from '@voxary/osr-parse';
import type { OsrErrorCode, OsrParseError, Replay } from '@voxary/osr-parse';

export class ParseStageError extends Error {
  readonly code: OsrErrorCode;

  constructor(cause: OsrParseError) {
    super(`Failed to parse replay: ${cause.message}`, { cause });
    this.name = 'ParseStageError';
    this.code = cause.code;
  }
}

function isOsrParseError(error: unknown): error is OsrParseError {
  if (!(error instanceof Error)) {
    return false;
  }
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' && code.startsWith('ERR_OSR_');
}

export async function parseStage(buffer: Buffer): Promise<Replay> {
  try {
    return await parse(buffer);
  } catch (error) {
    if (isOsrParseError(error)) {
      throw new ParseStageError(error);
    }
    throw error;
  }
}
