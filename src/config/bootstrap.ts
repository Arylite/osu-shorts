import { resolveBinary } from '../lib/system/resolve-binary.ts';
import type { Env } from './env.ts';

const DANSER_REPO_URL = 'https://github.com/Wieku/danser-go';
const FFMPEG_REPO_URL = 'https://ffmpeg.org/download.html';

export interface AppContext {
  readonly env: Env;
  readonly danserBinPath: string;
  readonly ffmpegBinPath: string;
}

export async function buildAppContext(env: Env): Promise<AppContext> {
  const [danserBinPath, ffmpegBinPath] = await Promise.all([
    resolveBinary({
      name: 'danser-go',
      envVar: 'DANSER_BIN_PATH',
      overridePath: env.DANSER_BIN_PATH,
      repoUrl: DANSER_REPO_URL,
    }),
    resolveBinary({
      name: 'ffmpeg',
      envVar: 'FFMPEG_BIN_PATH',
      overridePath: env.FFMPEG_BIN_PATH,
      repoUrl: FFMPEG_REPO_URL,
    }),
  ]);

  return { env, danserBinPath, ffmpegBinPath };
}
