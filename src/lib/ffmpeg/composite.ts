import { copyFile } from 'node:fs/promises';
import { runProcess as runProcessDefault } from '../system/run-process.ts';

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000;

export interface CompositeVideoInput {
  readonly ffmpegBinPath: string;
  readonly gameplayPath: string;
  readonly overlayPath: string | undefined;
  readonly outputPath: string;
  readonly enableOverlayFallback: boolean;
  readonly timeoutMs?: number;
}

export interface CompositeVideoDeps {
  readonly runProcess: typeof runProcessDefault;
}

const defaultDeps: CompositeVideoDeps = { runProcess: runProcessDefault };

export class CompositeError extends Error {
  readonly outputPath: string;

  constructor(outputPath: string, cause: unknown) {
    super(`ffmpeg failed to composite video "${outputPath}"`);
    this.name = 'CompositeError';
    this.outputPath = outputPath;
    this.cause = cause;
  }
}

export function buildOverlayArgs(input: CompositeVideoInput): string[] {
  if (input.overlayPath === undefined) {
    throw new Error('buildOverlayArgs requires an overlayPath');
  }

  return [
    '-y',
    '-i', input.gameplayPath,
    // ffmpeg's default codec auto-selection picks the native "vp9"
    // decoder, which silently drops WebM's alpha side-data. Forcing
    // libvpx-vp9 (which does support it) is required to read the
    // overlay's transparency correctly.
    '-c:v', 'libvpx-vp9',
    '-i', input.overlayPath,
    '-filter_complex', '[0:v][1:v]overlay=0:0:format=auto[outv]',
    '-map', '[outv]',
    '-map', '0:a?',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-movflags', '+faststart',
    input.outputPath,
  ];
}

export async function compositeVideo(
  input: CompositeVideoInput,
  deps: CompositeVideoDeps = defaultDeps,
): Promise<void> {
  if (input.overlayPath === undefined) {
    if (!input.enableOverlayFallback) {
      throw new CompositeError(
        input.outputPath,
        new Error(
          'no overlay available and ENABLE_OVERLAY_FALLBACK is not set',
        ),
      );
    }
    // Explicit opt-in only: ENABLE_OVERLAY_FALLBACK lets an operator
    // accept a gameplay-only passthrough instead of failing the job
    // when no overlay could be produced.
    await copyFile(input.gameplayPath, input.outputPath);
    return;
  }

  try {
    await deps.runProcess(input.ffmpegBinPath, {
      args: buildOverlayArgs(input),
      timeoutMs: input.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    });
  } catch (error) {
    throw new CompositeError(input.outputPath, error);
  }
}
