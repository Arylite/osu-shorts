import type { PipelineStageName } from './stage-name.ts';

// Mirrors @voxary/osr-parse's OsrErrorCode taxonomy style: a closed,
// SCREAMING_SNAKE union under one ERR_<DOMAIN>_ prefix, attached to
// errors via a `.code` field.
export type PipelineErrorCode =
  | 'ERR_PIPELINE_PARSE_FAILED'
  | 'ERR_PIPELINE_FETCH_STATS_FAILED'
  | 'ERR_PIPELINE_RENDER_GAMEPLAY_FAILED'
  | 'ERR_PIPELINE_BUILD_TIMELINE_FAILED'
  | 'ERR_PIPELINE_RENDER_OVERLAY_FAILED'
  | 'ERR_PIPELINE_COMPOSITE_FAILED'
  | 'ERR_PIPELINE_CLEANUP_FAILED';

const STAGE_ERROR_CODES: Record<PipelineStageName, PipelineErrorCode> = {
  parse: 'ERR_PIPELINE_PARSE_FAILED',
  'fetch-stats': 'ERR_PIPELINE_FETCH_STATS_FAILED',
  'render-gameplay': 'ERR_PIPELINE_RENDER_GAMEPLAY_FAILED',
  'build-timeline': 'ERR_PIPELINE_BUILD_TIMELINE_FAILED',
  'render-overlay': 'ERR_PIPELINE_RENDER_OVERLAY_FAILED',
  composite: 'ERR_PIPELINE_COMPOSITE_FAILED',
  cleanup: 'ERR_PIPELINE_CLEANUP_FAILED',
};

export function errorCodeForStage(
  stage: PipelineStageName,
): PipelineErrorCode {
  return STAGE_ERROR_CODES[stage];
}
