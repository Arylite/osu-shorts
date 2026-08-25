import { existsSync } from 'node:fs';
import { z } from 'zod';

const envSchema = z.object({
  OSU_API_CLIENT_ID: z.string().min(1, 'OSU_API_CLIENT_ID is required'),
  OSU_API_CLIENT_SECRET: z
    .string()
    .min(1, 'OSU_API_CLIENT_SECRET is required'),
  OUTPUT_DIR: z.string().min(1, 'OUTPUT_DIR is required'),
  DANSER_BIN_PATH: z.string().min(1).optional(),
  FFMPEG_BIN_PATH: z.string().min(1).optional(),
  ENABLE_OVERLAY_FALLBACK: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  RENDER_GAMEPLAY_MAX_CONCURRENT: z.coerce
    .number()
    .int()
    .positive()
    .optional()
    .default(2),
});

export type Env = z.infer<typeof envSchema>;

function assertBinaryOverrideExists(
  varName: string,
  path: string | undefined,
): void {
  if (path === undefined) {
    return;
  }
  if (!existsSync(path)) {
    throw new Error(
      `${varName} is set to "${path}" but no file exists there`,
    );
  }
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  assertBinaryOverrideExists('DANSER_BIN_PATH', result.data.DANSER_BIN_PATH);
  assertBinaryOverrideExists('FFMPEG_BIN_PATH', result.data.FFMPEG_BIN_PATH);

  return result.data;
}
