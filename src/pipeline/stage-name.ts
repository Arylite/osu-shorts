export type PipelineStageName =
  | 'parse'
  | 'fetch-stats'
  | 'render-gameplay'
  | 'build-timeline'
  | 'render-overlay'
  | 'composite'
  | 'cleanup';
