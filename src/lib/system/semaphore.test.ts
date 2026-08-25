import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { withSemaphoreSlot } from './semaphore.ts';

function getDefinitelyDeadPid(): number {
  const result = spawnSync(process.execPath, ['-e', '']);
  if (result.pid === undefined) {
    throw new Error('failed to spawn a throwaway process for the test');
  }
  return result.pid;
}

test('withSemaphoreSlot limits concurrent execution', async (t) => {
  const lockDir = await mkdtemp(join(tmpdir(), 'osu-shorts-sem-'));
  t.after(() => rm(lockDir, { recursive: true, force: true }));

  let current = 0;
  let maxObserved = 0;

  const task = () =>
    withSemaphoreSlot(
      { name: 'test', lockDir, maxConcurrent: 2, pollIntervalMs: 10 },
      async () => {
        current += 1;
        maxObserved = Math.max(maxObserved, current);
        await delay(50);
        current -= 1;
      },
    );

  await Promise.all([task(), task(), task(), task(), task()]);

  assert.equal(current, 0);
  assert.equal(maxObserved, 2);
});

test('withSemaphoreSlot steals a slot left by a dead process', async (t) => {
  const lockDir = await mkdtemp(join(tmpdir(), 'osu-shorts-sem-'));
  t.after(() => rm(lockDir, { recursive: true, force: true }));

  const slotDir = join(lockDir, 'test');
  await mkdir(slotDir, { recursive: true });
  await writeFile(
    join(slotDir, 'slot-0.lock'),
    String(getDefinitelyDeadPid()),
  );

  let ran = false;
  await withSemaphoreSlot(
    { name: 'test', lockDir, maxConcurrent: 1, pollIntervalMs: 10 },
    async () => {
      ran = true;
    },
  );

  assert.ok(ran);
});
