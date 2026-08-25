import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PID_FILE_NAME } from './system/pid-file.ts';

export interface Workspace {
  readonly id: string;
  readonly dir: string;
  cleanup(): Promise<void>;
}

export async function createWorkspace(
  outputDir: string,
): Promise<Workspace> {
  const id = randomUUID();
  const dir = join(outputDir, 'tmp', id);
  await mkdir(dir, { recursive: true });
  // Lets a startup sweep tell a crashed job's leftover directory
  // apart from one whose owning process is still legitimately alive.
  await writeFile(join(dir, PID_FILE_NAME), String(process.pid));

  return {
    id,
    dir,
    cleanup: () => rm(dir, { recursive: true, force: true }),
  };
}
