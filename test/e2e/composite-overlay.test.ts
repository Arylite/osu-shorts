import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { renderOverlay } from '../../src/overlay/render.ts';
import type { OverlayProps } from '../../src/overlay/props.ts';
import { runProcess } from '../../src/lib/system/run-process.ts';
import { compositeVideo } from '../../src/lib/ffmpeg/composite.ts';

const SAMPLE_PROPS: OverlayProps = {
  timeline: {
    mode: 'full',
    hits: [
      { time: 0, hitTime: 0, judgement: '300', combo: 1 },
      { time: 200, hitTime: 210, judgement: '300', combo: 2 },
      { time: 400, hitTime: 415, judgement: '100', combo: 3 },
    ],
  },
  playerName: 'tester',
  mods: ['HD'],
  beatmapVersion: 'Insane',
};

const BACKGROUND_RGB = [0, 0, 255] as const;
const CHANNEL_TOLERANCE = 20;

// Real ffmpeg + real Remotion, no danser needed: proves this
// machine's ffmpeg can actually decode the overlay's VP9 alpha (see
// composite.ts's decoder note - not every ffmpeg build can).
test(
  'compositing a real overlay onto gameplay is visible in the output',
  { timeout: 300_000 },
  async (t) => {
    const ffmpegBinPath = process.env.FFMPEG_BIN_PATH;
    if (ffmpegBinPath === undefined) {
      t.skip('set FFMPEG_BIN_PATH to a real ffmpeg to run this test');
      return;
    }

    const dir = await mkdtemp(join(tmpdir(), 'osu-shorts-overlay-real-'));
    t.after(() => rm(dir, { recursive: true, force: true }));

    const gameplayPath = join(dir, 'gameplay.mp4');
    const overlayPath = join(dir, 'overlay.webm');
    const outputPath = join(dir, 'final.mp4');
    const rawFramePath = join(dir, 'frame.rgb');

    // Synthetic 1s solid-blue "gameplay" clip - fast, no danser needed.
    await runProcess(ffmpegBinPath, {
      args: [
        '-y',
        '-f',
        'lavfi',
        '-i',
        'color=c=blue:s=1080x1920:d=1:r=30',
        '-pix_fmt',
        'yuv420p',
        gameplayPath,
      ],
      timeoutMs: 60_000,
    });

    await renderOverlay({ outputPath: overlayPath, props: SAMPLE_PROPS });

    await compositeVideo({
      ffmpegBinPath,
      gameplayPath,
      overlayPath,
      outputPath,
      enableOverlayFallback: false,
      timeoutMs: 120_000,
    });

    // InfoCard + ComboCounter are both visible from frame 0, so the
    // very first frame is enough to prove the overlay actually made
    // it into the final video, not just a copy of the background.
    await runProcess(ffmpegBinPath, {
      args: [
        '-y',
        '-i',
        outputPath,
        '-frames:v',
        '1',
        '-pix_fmt',
        'rgb24',
        '-f',
        'rawvideo',
        rawFramePath,
      ],
      timeoutMs: 60_000,
    });

    const raw = await readFile(rawFramePath);
    let nonBackgroundPixels = 0;

    for (let i = 0; i + 2 < raw.length; i += 3) {
      const r = raw[i] ?? 0;
      const g = raw[i + 1] ?? 0;
      const b = raw[i + 2] ?? 0;
      const matchesBackground =
        Math.abs(r - BACKGROUND_RGB[0]) <= CHANNEL_TOLERANCE &&
        Math.abs(g - BACKGROUND_RGB[1]) <= CHANNEL_TOLERANCE &&
        Math.abs(b - BACKGROUND_RGB[2]) <= CHANNEL_TOLERANCE;
      if (!matchesBackground) {
        nonBackgroundPixels += 1;
      }
    }

    assert.ok(nonBackgroundPixels > 100);
  },
);
