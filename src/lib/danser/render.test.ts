import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProcessTimeoutError } from '../system/run-process.ts';
import {
  buildDanserArgs,
  DanserRenderError,
  renderGameplay,
} from './render.ts';

test('renderGameplay builds the expected danser args', async () => {
  let received: { command: string; args: readonly string[] } | undefined;

  const input = {
    danserBinPath: 'C:\\tools\\danser-cli.exe',
    replayPath: 'C:\\work\\job-1\\replay.osr',
    outputPath: 'C:\\work\\job-1\\gameplay-raw.mp4',
    timeoutMs: 5000,
  };

  await renderGameplay(input, {
    runProcess: async (command, options) => {
      received = { command, args: options.args ?? [] };
      return { stdout: '', stderr: '', exitCode: 0 };
    },
  });

  assert.ok(received !== undefined);
  assert.equal(received.command, input.danserBinPath);
  assert.deepEqual(received.args, buildDanserArgs(input));
  assert.equal(received.args[0], `-replay=${input.replayPath}`);
  assert.equal(received.args[1], '-record');
  // Bare filename, no extension: danser appends the container
  // extension itself and resolves this relative to Recording.OutputDir.
  assert.equal(received.args[2], '-out=gameplay-raw');

  const sPatchArg = received.args[3] ?? '';
  assert.match(sPatchArg, /^-sPatch=/);
  const patch = JSON.parse(sPatchArg.slice('-sPatch='.length));
  assert.deepEqual(patch, {
    Recording: {
      FrameWidth: 1080,
      FrameHeight: 1920,
      OutputDir: 'C:\\work\\job-1',
      Container: 'mp4',
    },
  });
});

test('renderGameplay wraps a timeout into DanserRenderError', async () => {
  const replayPath = 'C:\\work\\job-1\\replay.osr';

  await assert.rejects(
    renderGameplay(
      {
        danserBinPath: 'C:\\tools\\danser-cli.exe',
        replayPath,
        outputPath: 'C:\\work\\job-1\\gameplay-raw.mp4',
        timeoutMs: 300,
      },
      {
        runProcess: async (command, options) => {
          throw new ProcessTimeoutError(
            command,
            options.timeoutMs,
            1234,
            '',
            '',
          );
        },
      },
    ),
    (error: unknown) => {
      assert.ok(error instanceof DanserRenderError);
      assert.equal(error.replayPath, replayPath);
      assert.ok(error.cause instanceof ProcessTimeoutError);
      return true;
    },
  );
});
