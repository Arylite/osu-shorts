import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAppContext } from './bootstrap.ts';
import type { Env } from './env.ts';
import { BinaryNotExecutableError } from '../lib/system/resolve-binary.ts';

test('buildAppContext fails when an override is missing', async () => {
  const env: Env = {
    OSU_API_CLIENT_ID: 'id',
    OSU_API_CLIENT_SECRET: 'secret',
    OUTPUT_DIR: '/tmp/osu-shorts',
    ENABLE_OVERLAY_FALLBACK: false,
    RENDER_GAMEPLAY_MAX_CONCURRENT: 2,
    DANSER_BIN_PATH: '/definitely/not/a/real/path/danser-go',
    FFMPEG_BIN_PATH: process.execPath,
  };

  await assert.rejects(
    buildAppContext(env),
    (error: unknown) => {
      assert.ok(error instanceof BinaryNotExecutableError);
      assert.match(error.message, /DANSER_BIN_PATH/);
      return true;
    },
  );
});
