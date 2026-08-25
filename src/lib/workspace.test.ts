import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createWorkspace } from './workspace.ts';
import { PID_FILE_NAME } from './system/pid-file.ts';

test('createWorkspace creates and cleans up a uuid dir', async () => {
  const outputDir = await mkdtemp(join(tmpdir(), 'osu-shorts-'));

  try {
    const workspace = await createWorkspace(outputDir);
    const dirStats = await stat(workspace.dir);
    assert.equal(dirStats.isDirectory(), true);
    assert.equal(workspace.dir.startsWith(outputDir), true);
    assert.ok(workspace.dir.endsWith(workspace.id));

    const pidText = await readFile(
      join(workspace.dir, PID_FILE_NAME),
      'utf8',
    );
    assert.equal(Number(pidText), process.pid);

    await workspace.cleanup();
    await assert.rejects(() => stat(workspace.dir));
  } finally {
    await rm(outputDir, { recursive: true, force: true });
  }
});
