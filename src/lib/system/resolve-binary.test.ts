import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BinaryNotExecutableError,
  BinaryNotFoundError,
  resolveBinary,
} from './resolve-binary.ts';
import { ProcessExitError } from './run-process.ts';

const REPO_URL = 'https://example.com/some-binary';

function unreachableRunProcess(): never {
  throw new Error('runProcess should not be called');
}

function unreachableAccess(): never {
  throw new Error('access should not be called');
}

test('resolveBinary throws when the override is not executable', async () => {
  const deps = {
    access: () => Promise.reject(new Error('EACCES')),
    runProcess: unreachableRunProcess,
  };

  await assert.rejects(
    resolveBinary(
      {
        name: 'ffmpeg',
        envVar: 'FFMPEG_BIN_PATH',
        overridePath: '/path/to/ffmpeg',
        repoUrl: REPO_URL,
      },
      deps,
    ),
    (error: unknown) => {
      assert.ok(error instanceof BinaryNotExecutableError);
      assert.match(error.message, /FFMPEG_BIN_PATH/);
      return true;
    },
  );
});

test('resolveBinary returns the override path when executable', async () => {
  const deps = {
    access: () => Promise.resolve(),
    runProcess: unreachableRunProcess,
  };

  const result = await resolveBinary(
    {
      name: 'ffmpeg',
      envVar: 'FFMPEG_BIN_PATH',
      overridePath: '/path/to/ffmpeg',
      repoUrl: REPO_URL,
    },
    deps,
  );

  assert.equal(result, '/path/to/ffmpeg');
});

test('resolveBinary throws when nothing is found on PATH', async () => {
  const deps = {
    access: unreachableAccess,
    runProcess: () =>
      Promise.reject(new ProcessExitError('where', 1, '', '')),
  };

  await assert.rejects(
    resolveBinary(
      {
        name: 'danser-go',
        envVar: 'DANSER_BIN_PATH',
        overridePath: undefined,
        repoUrl: REPO_URL,
      },
      deps,
    ),
    (error: unknown) => {
      assert.ok(error instanceof BinaryNotFoundError);
      assert.match(error.message, /danser-go/);
      assert.match(error.message, /DANSER_BIN_PATH/);
      assert.match(error.message, /example\.com/);
      return true;
    },
  );
});

test('resolveBinary returns the path found via which/where', async () => {
  const deps = {
    access: unreachableAccess,
    runProcess: () =>
      Promise.resolve({
        stdout: '/usr/bin/danser-go\n',
        stderr: '',
        exitCode: 0,
      }),
  };

  const result = await resolveBinary(
    {
      name: 'danser-go',
      envVar: 'DANSER_BIN_PATH',
      overridePath: undefined,
      repoUrl: REPO_URL,
    },
    deps,
  );

  assert.equal(result, '/usr/bin/danser-go');
});
