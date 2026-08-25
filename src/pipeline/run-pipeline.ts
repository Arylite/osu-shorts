import { copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { AppContext } from '../config/bootstrap.ts';
import { OsuAuth } from '../lib/osu-api/auth.ts';
import { OsuApiClient } from '../lib/osu-api/client.ts';
import { createWorkspace } from '../lib/workspace.ts';
import { createLogger } from '../lib/logging/logger.ts';
import type { Logger } from '../lib/logging/logger.ts';
import type { OverlayProps } from '../overlay/props.ts';
import type { OverlayTheme } from '../overlay/theme/schema.ts';
import { parseStage } from './stages/parse.ts';
import { fetchStatsStage } from './stages/fetch-stats.ts';
import type { ReplayStats } from './stages/fetch-stats.ts';
import { renderGameplayStage } from './stages/render-gameplay.ts';
import { buildTimelineStage } from './stages/build-timeline.ts';
import { renderOverlayStage } from './stages/render-overlay.ts';
import { compositeStage } from './stages/composite.ts';
import { cleanupStage } from './stages/cleanup.ts';
import type { PipelineStageName } from './stage-name.ts';
import { errorCodeForStage } from './error-codes.ts';
import type { PipelineErrorCode } from './error-codes.ts';

export type { PipelineStageName } from './stage-name.ts';
export type { PipelineErrorCode } from './error-codes.ts';

export interface PipelineProgressReporter {
  onStageStart(stage: PipelineStageName): void;
  onStageComplete(stage: PipelineStageName): void;
  onStageWarning?(stage: PipelineStageName, error: unknown): void;
}

export class PipelineStageError extends Error {
  readonly stage: PipelineStageName;
  readonly code: PipelineErrorCode;

  constructor(stage: PipelineStageName, cause: unknown) {
    super(`Pipeline stage "${stage}" failed`);
    this.name = 'PipelineStageError';
    this.stage = stage;
    this.code = errorCodeForStage(stage);
    this.cause = cause;
  }
}

export interface RunPipelineInput {
  readonly context: AppContext;
  readonly replayPath: string;
  readonly osrBuffer: Buffer;
  readonly finalOutputPath: string;
  readonly theme: OverlayTheme;
  readonly progress?: PipelineProgressReporter;
  readonly logger?: Logger;
}

async function runStage<T>(
  stage: PipelineStageName,
  progress: PipelineProgressReporter | undefined,
  logger: Logger,
  fn: () => Promise<T>,
): Promise<T> {
  progress?.onStageStart(stage);
  logger.info({ stage }, 'stage started');
  try {
    const result = await fn();
    progress?.onStageComplete(stage);
    logger.info({ stage }, 'stage completed');
    return result;
  } catch (error) {
    const stageError = new PipelineStageError(stage, error);
    logger.error(
      { stage, code: stageError.code, err: error },
      'stage failed',
    );
    throw stageError;
  }
}

function toScoreIdNumber(scoreId: bigint | null): number | undefined {
  return scoreId === null ? undefined : Number(scoreId);
}

export async function runPipeline(input: RunPipelineInput): Promise<void> {
  const { context, replayPath, osrBuffer, finalOutputPath, theme, progress } =
    input;
  const workspace = await createWorkspace(context.env.OUTPUT_DIR);
  // Job id = workspace id: every log line for this job's stages
  // carries it, giving a single correlation id across the run.
  const logger = (input.logger ?? createLogger()).child({
    jobId: workspace.id,
  });

  try {
    const replay = await runStage('parse', progress, logger, () =>
      parseStage(osrBuffer),
    );

    let stats: ReplayStats | undefined;
    try {
      const auth = new OsuAuth({
        clientId: context.env.OSU_API_CLIENT_ID,
        clientSecret: context.env.OSU_API_CLIENT_SECRET,
      });
      const client = new OsuApiClient(auth);
      stats = await runStage('fetch-stats', progress, logger, () =>
        fetchStatsStage(client, toScoreIdNumber(replay.header.scoreId)),
      );
    } catch (error) {
      // A stats fetch failure shouldn't abort a video that would
      // otherwise render fine - the overlay below degrades on its
      // own (build-timeline falls back without a beatmap id).
      progress?.onStageWarning?.('fetch-stats', error);
    }

    const gameplayPath = await runStage(
      'render-gameplay',
      progress,
      logger,
      () =>
        renderGameplayStage({
          danserBinPath: context.danserBinPath,
          replayPath,
          workspaceDir: workspace.dir,
          lockDir: join(context.env.OUTPUT_DIR, '.locks'),
          maxConcurrent: context.env.RENDER_GAMEPLAY_MAX_CONCURRENT,
        }),
    );

    let overlayPath: string | undefined;
    try {
      const beatmapId = stats?.mode === 'full' ? stats.beatmap.id : undefined;
      const timeline = await runStage(
        'build-timeline',
        progress,
        logger,
        () => buildTimelineStage(replay, beatmapId),
      );

      const overlayProps: OverlayProps = {
        timeline,
        playerName: replay.header.playerName,
        mods: replay.header.modsList,
        beatmapVersion: stats?.mode === 'full' ? stats.beatmap.version : '',
      };

      overlayPath = await runStage(
        'render-overlay',
        progress,
        logger,
        () =>
          renderOverlayStage({
            workspaceDir: workspace.dir,
            props: overlayProps,
            theme,
          }),
      );
    } catch (error) {
      // Same reasoning as composite's own ENABLE_OVERLAY_FALLBACK: a
      // failed overlay doesn't have to sink an otherwise-good video.
      // composite is the single authority on whether shipping without
      // one is actually acceptable.
      const stage =
        error instanceof PipelineStageError ? error.stage : 'render-overlay';
      progress?.onStageWarning?.(stage, error);
    }

    await runStage('composite', progress, logger, async () => {
      const compositedPath = await compositeStage({
        ffmpegBinPath: context.ffmpegBinPath,
        gameplayPath,
        overlayPath,
        workspaceDir: workspace.dir,
        enableOverlayFallback: context.env.ENABLE_OVERLAY_FALLBACK,
      });
      await copyFile(compositedPath, finalOutputPath);
    });
  } finally {
    progress?.onStageStart('cleanup');
    logger.info({ stage: 'cleanup' }, 'stage started');
    try {
      await cleanupStage(workspace);
      progress?.onStageComplete('cleanup');
      logger.info({ stage: 'cleanup' }, 'stage completed');
    } catch (error) {
      // The deliverable is already copied out by this point; a
      // leftover workspace dir is a non-fatal warning, not a reason
      // to mask (or invent) a pipeline failure.
      logger.warn({ stage: 'cleanup', err: error }, 'stage failed');
      progress?.onStageWarning?.('cleanup', error);
    }
  }
}
