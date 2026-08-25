import { resolve } from 'node:path';
import {
  renderGameplay as renderGameplayDefault,
} from '../../lib/danser/render.ts';
import type { RenderGameplayInput } from '../../lib/danser/render.ts';
import { withSemaphoreSlot } from '../../lib/system/semaphore.ts';

const OUTPUT_FILENAME = 'gameplay-raw.mp4';
const SEMAPHORE_NAME = 'render-gameplay';

export interface RenderGameplayStageInput {
  readonly danserBinPath: string;
  readonly replayPath: string;
  readonly workspaceDir: string;
  readonly lockDir: string;
  readonly maxConcurrent: number;
  readonly timeoutMs?: number;
}

export interface RenderGameplayStageDeps {
  readonly renderGameplay: (input: RenderGameplayInput) => Promise<void>;
}

const defaultDeps: RenderGameplayStageDeps = {
  renderGameplay: renderGameplayDefault,
};

export async function renderGameplayStage(
  input: RenderGameplayStageInput,
  deps: RenderGameplayStageDeps = defaultDeps,
): Promise<string> {
  const outputPath = resolve(input.workspaceDir, OUTPUT_FILENAME);

  // Basic cross-process concurrency guard: several parallel CLI
  // invocations won't all launch danser at once.
  await withSemaphoreSlot(
    {
      name: SEMAPHORE_NAME,
      lockDir: input.lockDir,
      maxConcurrent: input.maxConcurrent,
    },
    () =>
      deps.renderGameplay({
        danserBinPath: input.danserBinPath,
        replayPath: input.replayPath,
        outputPath,
        timeoutMs: input.timeoutMs,
      }),
  );

  return outputPath;
}
