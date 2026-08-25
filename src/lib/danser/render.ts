import { basename, dirname, extname } from 'node:path';
import { runProcess as runProcessDefault } from '../system/run-process.ts';
import type { DanserSettingsPatch } from './settings.ts';

const VERTICAL_WIDTH = 1080;
const VERTICAL_HEIGHT = 1920;
const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000;

export interface RenderGameplayInput {
  readonly danserBinPath: string;
  readonly replayPath: string;
  readonly outputPath: string;
  readonly timeoutMs?: number;
}

export interface RenderGameplayDeps {
  readonly runProcess: typeof runProcessDefault;
}

const defaultDeps: RenderGameplayDeps = { runProcess: runProcessDefault };

export class DanserRenderError extends Error {
  readonly replayPath: string;

  constructor(replayPath: string, cause: unknown) {
    super(`danser-go failed to render replay "${replayPath}"`);
    this.name = 'DanserRenderError';
    this.replayPath = replayPath;
    this.cause = cause;
  }
}

export function buildDanserArgs(input: RenderGameplayInput): string[] {
  // danser resolves -out relative to Recording.OutputDir (default
  // "videos" under its own install dir) and appends the container
  // extension itself - an absolute path or a name that already ends
  // in .mp4 breaks it. So we redirect OutputDir to our target
  // directory and pass just the bare filename.
  const outputDir = dirname(input.outputPath);
  const outputName = basename(input.outputPath, extname(input.outputPath));

  const settingsPatch: DanserSettingsPatch = {
    Recording: {
      FrameWidth: VERTICAL_WIDTH,
      FrameHeight: VERTICAL_HEIGHT,
      OutputDir: outputDir,
      Container: 'mp4',
    },
  };

  return [
    `-replay=${input.replayPath}`,
    '-record',
    `-out=${outputName}`,
    `-sPatch=${JSON.stringify(settingsPatch)}`,
  ];
}

export async function renderGameplay(
  input: RenderGameplayInput,
  deps: RenderGameplayDeps = defaultDeps,
): Promise<void> {
  try {
    await deps.runProcess(input.danserBinPath, {
      args: buildDanserArgs(input),
      timeoutMs: input.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    });
  } catch (error) {
    throw new DanserRenderError(input.replayPath, error);
  }
}
