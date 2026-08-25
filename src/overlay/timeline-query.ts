import type {
  ComboPoint,
  Judgement,
  Timeline,
  TimelineHit,
} from '../pipeline/stages/build-timeline.ts';

// Pure selectors over an already-built Timeline: "what should the
// overlay show at this frame's timestamp". No judgement is decided
// here - hits arrive pre-classified from build-timeline.ts.

export function getComboAt(timeline: Timeline, timeMs: number): number {
  if (timeline.mode === 'degraded') {
    return interpolateCombo(timeline.combo, timeMs);
  }
  return latestHitUpTo(timeline.hits, timeMs)?.combo ?? 0;
}

export function getLatestJudgementAt(
  timeline: Timeline,
  timeMs: number,
  visibleForMs: number,
): Judgement | undefined {
  if (timeline.mode === 'degraded') {
    return undefined;
  }
  const hit = latestHitUpTo(timeline.hits, timeMs);
  if (hit === undefined || timeMs - hit.hitTime > visibleForMs) {
    return undefined;
  }
  return hit.judgement;
}

export interface AccuracyPoint {
  readonly time: number;
  readonly accuracy: number;
}

const JUDGEMENT_VALUE: Record<Judgement, number> = {
  '300': 300,
  '100': 100,
  '50': 50,
  miss: 0,
};

export function getAccuracyCurveUpTo(
  timeline: Timeline,
  timeMs: number,
): readonly AccuracyPoint[] {
  if (timeline.mode === 'degraded') {
    return [];
  }

  const points: AccuracyPoint[] = [];
  let totalValue = 0;
  let count = 0;

  for (const hit of timeline.hits) {
    if (hit.hitTime > timeMs) {
      break;
    }
    totalValue += JUDGEMENT_VALUE[hit.judgement];
    count += 1;
    points.push({ time: hit.hitTime, accuracy: totalValue / (count * 300) });
  }

  return points;
}

function latestHitUpTo(
  hits: readonly TimelineHit[],
  timeMs: number,
): TimelineHit | undefined {
  let latest: TimelineHit | undefined;
  for (const hit of hits) {
    if (hit.hitTime > timeMs) {
      break;
    }
    latest = hit;
  }
  return latest;
}

function interpolateCombo(
  points: readonly ComboPoint[],
  timeMs: number,
): number {
  const first = points[0];
  const last = points[points.length - 1];
  if (first === undefined || last === undefined) {
    return 0;
  }
  if (timeMs <= first.time) {
    return first.combo;
  }
  if (timeMs >= last.time) {
    return last.combo;
  }
  const span = last.time - first.time;
  if (span <= 0) {
    return last.combo;
  }
  const ratio = (timeMs - first.time) / span;
  return Math.round(first.combo + (last.combo - first.combo) * ratio);
}
