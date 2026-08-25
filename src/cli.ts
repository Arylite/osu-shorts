import { existsSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { loadEnv } from './config/env.ts';
import { buildAppContext } from './config/bootstrap.ts';
import { OsuAuthError } from './lib/osu-api/auth.ts';
import { OsuApiError } from './lib/osu-api/client.ts';
import { DanserRenderError } from './lib/danser/render.ts';
import { CompositeError } from './lib/ffmpeg/composite.ts';
import { ParseStageError } from './pipeline/stages/parse.ts';
import { PipelineStageError, runPipeline } from './pipeline/run-pipeline.ts';
import type { PipelineProgressReporter } from './pipeline/run-pipeline.ts';
import type { PipelineStageName } from './pipeline/run-pipeline.ts';
import {
  ThemeValidationError,
  loadTheme,
} from './overlay/theme/load-theme.ts';
import { sweepOrphanedWorkspaces } from './lib/sweep-workspaces.ts';
import { createLogger } from './lib/logging/logger.ts';

const DEFAULT_THEME_NAME = 'minimal';

const STAGE_LABELS: Record<PipelineStageName, string> = {
  parse: 'Parsing replay',
  'fetch-stats': 'Fetching stats',
  'render-gameplay': 'Rendering gameplay',
  'build-timeline': 'Building timeline',
  'render-overlay': 'Rendering overlay',
  composite: 'Compositing video',
  cleanup: 'Cleaning up',
};

function describeCause(cause: unknown): string {
  // onStageWarning receives the raw PipelineStageError thrown by
  // runStage() (unlike the fatal path below, which already unwraps
  // one level) - unwrap it the same way so the actual reason shows,
  // not just "Pipeline stage ... failed".
  if (cause instanceof PipelineStageError) {
    return describeCause(cause.cause);
  }
  if (cause instanceof ParseStageError) {
    return `${cause.code}: ${cause.message}`;
  }
  if (cause instanceof OsuApiError || cause instanceof OsuAuthError) {
    return `HTTP ${cause.status}: ${cause.message}`;
  }
  if (cause instanceof DanserRenderError || cause instanceof CompositeError) {
    return cause.message;
  }
  if (cause instanceof ThemeValidationError) {
    return cause.message;
  }
  return cause instanceof Error ? cause.message : String(cause);
}

function describeError(error: unknown): string {
  if (error instanceof PipelineStageError) {
    return `[${error.stage}] (${error.code}) ${describeCause(error.cause)}`;
  }
  return error instanceof Error ? error.message : String(error);
}

function createConsoleReporter(): PipelineProgressReporter {
  return {
    onStageStart(stage) {
      process.stdout.write(`-> ${STAGE_LABELS[stage]}...\n`);
    },
    onStageComplete(stage) {
      process.stdout.write(`   done: ${STAGE_LABELS[stage]}\n`);
    },
    onStageWarning(stage, error) {
      process.stderr.write(
        `   warning [${stage}]: ${describeCause(error)}\n`,
      );
    },
  };
}

function printUsage(): void {
  process.stderr.write(
    'Usage: osu-shorts <score-id|path-to-osr> <output.mp4> ' +
      '[--theme <name-or-path>]\n',
  );
}

interface ParsedArgs {
  readonly positional: readonly string[];
  readonly theme: string;
}

function parseArgs(argv: readonly string[]): ParsedArgs {
  const positional: string[] = [];
  let theme = DEFAULT_THEME_NAME;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--theme') {
      const value = argv[i + 1];
      if (value === undefined) {
        throw new Error('--theme requires a value');
      }
      theme = value;
      i += 1;
      continue;
    }
    if (arg !== undefined) {
      positional.push(arg);
    }
  }

  return { positional, theme };
}

async function resolveReplaySource(
  source: string,
): Promise<{ replayPath: string; osrBuffer: Buffer }> {
  if (existsSync(source) && statSync(source).isFile()) {
    const replayPath = resolve(source);
    return { replayPath, osrBuffer: await readFile(replayPath) };
  }

  if (/^\d+$/.test(source)) {
    throw new Error(
      `rendering from a bare score id ("${source}") is not ` +
        'supported yet; pass the path to a downloaded .osr file ' +
        'instead',
    );
  }

  throw new Error(
    `"${source}" is neither an existing .osr file nor a valid score id`,
  );
}

export async function main(): Promise<void> {
  const { positional, theme: themeArg } = parseArgs(process.argv.slice(2));
  const [source, outputArg] = positional;

  if (source === undefined || outputArg === undefined) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  const { replayPath, osrBuffer } = await resolveReplaySource(source);
  const env = loadEnv();
  const logger = createLogger();

  const removed = await sweepOrphanedWorkspaces(env.OUTPUT_DIR);
  if (removed.length > 0) {
    logger.info(
      { removed },
      `swept ${removed.length} orphaned workspace dir(s)`,
    );
  }

  const context = await buildAppContext(env);
  const finalOutputPath = resolve(outputArg);

  const theme = await loadTheme(themeArg, {
    warn: (message) => process.stderr.write(`warning: ${message}\n`),
  });

  await runPipeline({
    context,
    replayPath,
    osrBuffer,
    finalOutputPath,
    theme,
    progress: createConsoleReporter(),
    logger,
  });

  process.stdout.write(`Done: ${finalOutputPath}\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`${describeError(error)}\n`);
  process.exitCode = 1;
});
