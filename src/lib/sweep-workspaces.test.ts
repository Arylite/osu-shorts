import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { sweepOrphanedWorkspaces } from './sweep-workspaces.ts';
import { PID_FILE_NAME } from './system/pid-file.ts';

function getDefinitelyDeadPid(): number {
  const result = spawnSync(process.execPath, ['-e', '']);
  if (result.pid === undefined) {
    throw new Error('failed to spawn a throwaway process for the test');
  }
  return result.pid;
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

test('sweepOrphanedWorkspaces removes crashed jobs, keeps live', async (t) => {
  const outputDir = await mkdtemp(join(tmpdir(), 'osu-shorts-sweep-'));
  t.after(() => rm(outputDir, { recursive: true, force: true }));

  const tmpDir = join(outputDir, 'tmp');
  const orphanDir = join(tmpDir, 'orphan-job');
  const liveDir = join(tmpDir, 'live-job');
  const noPidDir = join(tmpDir, 'no-pid-job');

  await mkdir(orphanDir, { recursive: true });
  await mkdir(liveDir, { recursive: true });
  await mkdir(noPidDir, { recursive: true });

  await writeFile(
    join(orphanDir, PID_FILE_NAME),
    String(getDefinitelyDeadPid()),
  );
  await writeFile(join(liveDir, PID_FILE_NAME), String(process.pid));
  // noPidDir intentionally has no pid file.

  const removed = await sweepOrphanedWorkspaces(outputDir);

  assert.equal(removed.length, 2);
  assert.ok(removed.includes(orphanDir));
  assert.ok(removed.includes(noPidDir));

  assert.equal(await exists(orphanDir), false);
  assert.equal(await exists(noPidDir), false);
  assert.equal(await exists(liveDir), true);
});

test('sweepOrphanedWorkspaces is a no-op with no tmp dir', async (t) => {
  const outputDir = await mkdtemp(join(tmpdir(), 'osu-shorts-sweep-'));
  t.after(() => rm(outputDir, { recursive: true, force: true }));

  const removed = await sweepOrphanedWorkspaces(outputDir);

  assert.deepEqual(removed, []);
});
