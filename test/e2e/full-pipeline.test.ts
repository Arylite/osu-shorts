import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildAppContext } from '../../src/config/bootstrap.ts';
import { loadTheme } from '../../src/overlay/theme/load-theme.ts';
import { runPipeline } from '../../src/pipeline/run-pipeline.ts';

const EXPECTED_STAGES = [
  'parse',
  'render-gameplay',
  'build-timeline',
  'render-overlay',
  'composite',
  'cleanup',
];

// Opt-in: this test drives real danser, real ffmpeg (needs
// libvpx-vp9 to decode the overlay's alpha - see composite.ts's
// decoder note; danser's own bundled ffmpeg lacks it) and real
// Remotion rendering. Point OSU_SHORTS_TEST_OSR_PATH at a real .osr
// file, and DANSER_BIN_PATH/FFMPEG_BIN_PATH at the binaries if they
// aren't on PATH, to run it for real. A full run (real danser render
// + real overlay render at full replay length + real ffmpeg
// composite) takes a few minutes.
test(
  'full pipeline produces a non-empty mp4 with a visible overlay',
  { timeout: 600_000 },
  async (t) => {
    const osrPath = process.env.OSU_SHORTS_TEST_OSR_PATH;
    if (osrPath === undefined || !existsSync(osrPath)) {
      t.skip(
        'set OSU_SHORTS_TEST_OSR_PATH to a real .osr file to run this ' +
          'e2e test against real danser/ffmpeg binaries',
      );
      return;
    }

    const outputDir = await mkdtemp(join(tmpdir(), 'osu-shorts-e2e-'));
    t.after(() => rm(outputDir, { recursive: true, force: true }));

    let context;
    try {
      context = await buildAppContext({
        OSU_API_CLIENT_ID: 'e2e-test',
        OSU_API_CLIENT_SECRET: 'e2e-test',
        OUTPUT_DIR: outputDir,
        // Off on purpose: if overlay rendering silently fell back to
        // passthrough this test must fail loudly, not pass anyway.
        ENABLE_OVERLAY_FALLBACK: false,
        RENDER_GAMEPLAY_MAX_CONCURRENT: 2,
        DANSER_BIN_PATH: process.env.DANSER_BIN_PATH,
        FFMPEG_BIN_PATH: process.env.FFMPEG_BIN_PATH,
      });
    } catch {
      t.skip('danser and/or ffmpeg are not available on this machine');
      return;
    }

    const finalOutputPath = join(outputDir, 'final.mp4');
    const osrBuffer = await readFile(osrPath);
    const events: string[] = [];
    const theme = await loadTheme('competitive');

    await runPipeline({
      context,
      replayPath: osrPath,
      osrBuffer,
      finalOutputPath,
      theme,
      progress: {
        onStageStart: (stage) => events.push(`start:${stage}`),
        onStageComplete: (stage) => events.push(`complete:${stage}`),
        onStageWarning: (stage) => events.push(`warning:${stage}`),
      },
    });

    const finalStats = await stat(finalOutputPath);
    assert.ok(finalStats.size > 0);

    for (const stage of EXPECTED_STAGES) {
      assert.ok(events.includes(`start:${stage}`), `missing start:${stage}`);
      assert.ok(
        events.includes(`complete:${stage}`),
        `missing complete:${stage}`,
      );
    }
    assert.ok(!events.includes('warning:build-timeline'));
    assert.ok(!events.includes('warning:render-overlay'));
  },
);
