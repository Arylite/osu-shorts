import { mkdir, open, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { isPidAlive } from './pid-file.ts';

const DEFAULT_POLL_INTERVAL_MS = 200;

export interface SemaphoreOptions {
  // Identifies this semaphore (e.g. "render-gameplay"); separate
  // names get separate slot pools under the same lockDir.
  readonly name: string;
  readonly lockDir: string;
  readonly maxConcurrent: number;
  readonly pollIntervalMs?: number;
}

// A basic, dependency-free, cross-*process* semaphore backed by
// exclusive file creation - not a distributed queue, just enough to
// stop several concurrent CLI invocations from all hammering
// render-gameplay at once. A slot whose owning pid has died (crash)
// is stolen rather than left stuck forever.
async function acquireSlot(
  slotDir: string,
  maxConcurrent: number,
  pollIntervalMs: number,
): Promise<string> {
  await mkdir(slotDir, { recursive: true });

  for (;;) {
    for (let i = 0; i < maxConcurrent; i += 1) {
      const slotPath = join(slotDir, `slot-${i}.lock`);
      try {
        const handle = await open(slotPath, 'wx');
        await handle.writeFile(String(process.pid));
        await handle.close();
        return slotPath;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
          throw error;
        }
        if (await isSlotStale(slotPath)) {
          await rm(slotPath, { force: true });
        }
      }
    }
    await delay(pollIntervalMs);
  }
}

async function isSlotStale(slotPath: string): Promise<boolean> {
  try {
    const handle = await open(slotPath, 'r');
    const pidText = await handle.readFile('utf8');
    await handle.close();
    return !isPidAlive(Number(pidText.trim()));
  } catch {
    // Slot disappeared between the failed open and this check, or
    // isn't readable yet - not our problem to resolve, try again.
    return false;
  }
}

export async function withSemaphoreSlot<T>(
  options: SemaphoreOptions,
  fn: () => Promise<T>,
): Promise<T> {
  const slotDir = join(options.lockDir, options.name);
  const slotPath = await acquireSlot(
    slotDir,
    options.maxConcurrent,
    options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS,
  );

  try {
    return await fn();
  } finally {
    await rm(slotPath, { force: true });
  }
}
