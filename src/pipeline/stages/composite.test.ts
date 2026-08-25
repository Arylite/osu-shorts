import assert from 'node:assert/strict';
import { isAbsolute } from 'node:path';
import { test } from 'node:test';
import { compositeStage } from './composite.ts';

test('compositeStage returns an absolute final.mp4 path', async () => {
  let received: { gameplayPath: string; overlayPath: string | undefined } |
    undefined;

  const result = await compositeStage(
    {
      ffmpegBinPath: 'C:\\tools\\ffmpeg.exe',
      gameplayPath: 'C:\\work\\job-1\\gameplay-raw.mp4',
      overlayPath: undefined,
      workspaceDir: 'C:\\work\\job-1',
      enableOverlayFallback: true,
    },
    {
      compositeVideo: async (input) => {
        received = {
          gameplayPath: input.gameplayPath,
          overlayPath: input.overlayPath,
        };
      },
    },
  );

  assert.ok(isAbsolute(result));
  assert.equal(result, 'C:\\work\\job-1\\final.mp4');
  assert.ok(received !== undefined);
  assert.equal(received.gameplayPath, 'C:\\work\\job-1\\gameplay-raw.mp4');
  assert.equal(received.overlayPath, undefined);
});
