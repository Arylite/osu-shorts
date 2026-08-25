import type {
  OsuApiClient,
  OsuBeatmap,
  OsuScore,
  OsuUser,
} from '../../lib/osu-api/client.ts';

export interface FullStats {
  readonly mode: 'full';
  readonly beatmap: OsuBeatmap;
  readonly score: OsuScore;
  readonly user: OsuUser;
}

export interface DegradedStats {
  readonly mode: 'degraded';
  readonly reason: 'no-score-id';
}

export type ReplayStats = FullStats | DegradedStats;

export async function fetchStatsStage(
  client: OsuApiClient,
  scoreId: number | undefined,
): Promise<ReplayStats> {
  if (scoreId === undefined) {
    return { mode: 'degraded', reason: 'no-score-id' };
  }

  const score = await client.getScore(scoreId);
  const [beatmap, user] = await Promise.all([
    client.getBeatmap(score.beatmap_id),
    client.getUser(score.user_id),
  ]);

  return { mode: 'full', beatmap, score, user };
}
