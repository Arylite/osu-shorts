import type { Workspace } from '../../lib/workspace.ts';

export async function cleanupStage(workspace: Workspace): Promise<void> {
  await workspace.cleanup();
}
