import pino from 'pino';

export type Logger = pino.Logger;

const rootLogger: Logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
});

// Callers derive a job-scoped logger via .child({ jobId }) so the
// same correlation id appears on every log line for that job's
// stages - see run-pipeline.ts.
export function createLogger(): Logger {
  return rootLogger;
}
