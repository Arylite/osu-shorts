import { resolve } from 'node:path';
import {
  compositeVideo as compositeVideoDefault,
} from '../../lib/ffmpeg/composite.ts';
import type { CompositeVideoInput } from '../../lib/ffmpeg/composite.ts';

const OUTPUT_FILENAME = 'final.mp4';

export interface CompositeStageInput {
  readonly ffmpegBinPath: string;
  readonly gameplayPath: string;
  readonly overlayPath: string | undefined;
  readonly workspaceDir: string;
  readonly enableOverlayFallback: boolean;
  readonly timeoutMs?: number;
}

export interface CompositeStageDeps {
  readonly compositeVideo: (input: CompositeVideoInput) => Promise<void>;
}

const defaultDeps: CompositeStageDeps = {
  compositeVideo: compositeVideoDefault,
};

export async function compositeStage(
  input: CompositeStageInput,
  deps: CompositeStageDeps = defaultDeps,
): Promise<string> {
  const outputPath = resolve(input.workspaceDir, OUTPUT_FILENAME);

  await deps.compositeVideo({
    ffmpegBinPath: input.ffmpegBinPath,
    gameplayPath: input.gameplayPath,
    overlayPath: input.overlayPath,
    outputPath,
    enableOverlayFallback: input.enableOverlayFallback,
    timeoutMs: input.timeoutMs,
  });

  return outputPath;
}
