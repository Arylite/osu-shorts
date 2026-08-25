import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  CompositeError,
  buildOverlayArgs,
  compositeVideo,
} from './composite.ts';

test('passthrough copies gameplay.mp4 when fallback is enabled', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'osu-shorts-composite-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const gameplayPath = join(dir, 'gameplay-raw.mp4');
  const outputPath = join(dir, 'final.mp4');
  await writeFile(gameplayPath, 'fake mp4 bytes');

  let runProcessCalls = 0;

  await compositeVideo(
    {
      ffmpegBinPath: 'unused',
      gameplayPath,
      overlayPath: undefined,
      outputPath,
      enableOverlayFallback: true,
    },
    {
      runProcess: async () => {
        runProcessCalls += 1;
        return { stdout: '', stderr: '', exitCode: 0 };
      },
    },
  );

  const copied = await readFile(outputPath, 'utf8');
  assert.equal(copied, 'fake mp4 bytes');
  assert.equal(runProcessCalls, 0);
});

test('throws when no overlay and the fallback is off', async () => {
  await assert.rejects(
    compositeVideo(
      {
        ffmpegBinPath: 'unused',
        gameplayPath: 'gameplay-raw.mp4',
        overlayPath: undefined,
        outputPath: 'final.mp4',
        enableOverlayFallback: false,
      },
      {
        runProcess: async () => {
          throw new Error('runProcess should not be called');
        },
      },
    ),
    (error: unknown) => error instanceof CompositeError,
  );
});

test('buildOverlayArgs builds a complete overlay filter', () => {
  const args = buildOverlayArgs({
    ffmpegBinPath: 'ffmpeg',
    gameplayPath: 'C:\\work\\gameplay-raw.mp4',
    overlayPath: 'C:\\work\\overlay.mov',
    outputPath: 'C:\\work\\final.mp4',
    enableOverlayFallback: false,
  });

  assert.deepEqual(args, [
    '-y',
    '-i', 'C:\\work\\gameplay-raw.mp4',
    '-c:v', 'libvpx-vp9',
    '-i', 'C:\\work\\overlay.mov',
    '-filter_complex', '[0:v][1:v]overlay=0:0:format=auto[outv]',
    '-map', '[outv]',
    '-map', '0:a?',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-movflags', '+faststart',
    'C:\\work\\final.mp4',
  ]);
});
