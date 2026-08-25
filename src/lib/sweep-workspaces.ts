import { readdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { PID_FILE_NAME, isPidAlive } from './system/pid-file.ts';

async function isOwnedByLiveProcess(workspaceDir: string): Promise<boolean> {
  let pidText: string;
  try {
    pidText = await readFile(join(workspaceDir, PID_FILE_NAME), 'utf8');
  } catch {
    // No pid file: predates this feature, or genuinely mid-creation.
    // Either way there's no way to prove it's still owned, so treat
    // it as orphaned rather than leak it forever.
    return false;
  }
  return isPidAlive(Number(pidText.trim()));
}

// Deletes workspace directories under OUTPUT_DIR/tmp whose owning
// process is no longer alive (crash leftovers). Never touches a
// directory whose pid is still running, even if a different job is
// concurrently using it.
export async function sweepOrphanedWorkspaces(
  outputDir: string,
): Promise<string[]> {
  const tmpDir = join(outputDir, 'tmp');

  let entries;
  try {
    entries = await readdir(tmpDir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }
    throw error;
  }

  const removed: string[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }
    const workspaceDir = join(tmpDir, entry.name);
    if (!(await isOwnedByLiveProcess(workspaceDir))) {
      await rm(workspaceDir, { recursive: true, force: true });
      removed.push(workspaceDir);
    }
  }

  return removed;
}
