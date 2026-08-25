import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { test } from 'node:test';
import { renderGameplayStage } from './render-gameplay.ts';

test('renderGameplayStage returns an absolute mp4 path', async (t) => {
  const lockDir = await mkdtemp(join(tmpdir(), 'osu-shorts-lock-'));
  t.after(() => rm(lockDir, { recursive: true, force: true }));

  let received: { danserBinPath: string; replayPath: string } | undefined;

  const result = await renderGameplayStage(
    {
      danserBinPath: 'C:\\tools\\danser-cli.exe',
      replayPath: 'C:\\work\\job-1\\replay.osr',
      workspaceDir: 'C:\\work\\job-1',
      lockDir,
      maxConcurrent: 2,
    },
    {
      renderGameplay: async (input) => {
        received = {
          danserBinPath: input.danserBinPath,
          replayPath: input.replayPath,
        };
      },
    },
  );

  assert.ok(isAbsolute(result));
  assert.equal(result, 'C:\\work\\job-1\\gameplay-raw.mp4');
  assert.ok(received !== undefined);
  assert.equal(received.danserBinPath, 'C:\\tools\\danser-cli.exe');
  assert.equal(received.replayPath, 'C:\\work\\job-1\\replay.osr');
});
