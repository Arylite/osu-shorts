import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

// Some assets (Remotion's Root.tsx source, theme presets/fonts) must
// be resolved relative to the project root rather than to a given
// file's own location, since that location differs between running
// from source (src/) and from a compiled build (dist/).
export function findProjectRoot(startDir: string): string {
  let dir = startDir;
  for (;;) {
    if (existsSync(join(dir, 'package.json'))) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error('could not locate project root (package.json)');
    }
    dir = parent;
  }
}
