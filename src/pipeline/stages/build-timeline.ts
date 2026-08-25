import type { Replay } from '@voxary/osr-parse';

const BEATMAP_FILE_BASE_URL = 'https://osu.ppy.sh/osu';
const DEFAULT_OVERALL_DIFFICULTY = 5;

export type Judgement = '300' | '100' | '50' | 'miss';

export interface TimelineHit {
  readonly time: number;
  readonly hitTime: number;
  readonly judgement: Judgement;
  readonly combo: number;
}

export interface FullTimeline {
  readonly mode: 'full';
  readonly hits: readonly TimelineHit[];
}

export interface ComboPoint {
  readonly time: number;
  readonly combo: number;
}

export interface DegradedTimeline {
  readonly mode: 'degraded';
  readonly reason: 'beatmap-unavailable';
  readonly combo: readonly ComboPoint[];
}

export type Timeline = FullTimeline | DegradedTimeline;

export interface BuildTimelineDeps {
  readonly fetch: typeof fetch;
}

const defaultDeps: BuildTimelineDeps = { fetch: globalThis.fetch };

interface HitWindows {
  readonly window300: number;
  readonly window100: number;
  readonly window50: number;
}

interface ParsedBeatmap {
  readonly overallDifficulty: number;
  readonly hitObjectTimes: readonly number[];
}

function parseOsuFile(text: string): ParsedBeatmap {
  let overallDifficulty = DEFAULT_OVERALL_DIFFICULTY;
  const hitObjectTimes: number[] = [];
  let section = '';

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.length === 0 || line.startsWith('//')) {
      continue;
    }
    if (line.startsWith('[') && line.endsWith(']')) {
      section = line.slice(1, -1);
      continue;
    }

    if (section === 'Difficulty') {
      const [key, value] = line.split(':');
      if (key === 'OverallDifficulty' && value !== undefined) {
        overallDifficulty = Number(value.trim());
      }
    } else if (section === 'HitObjects') {
      const time = Number(line.split(',')[2]);
      if (Number.isFinite(time)) {
        hitObjectTimes.push(time);
      }
    }
  }

  hitObjectTimes.sort((a, b) => a - b);
  return { overallDifficulty, hitObjectTimes };
}

function computeHitWindows(overallDifficulty: number): HitWindows {
  return {
    window300: 80 - 6 * overallDifficulty,
    window100: 140 - 8 * overallDifficulty,
    window50: 200 - 10 * overallDifficulty,
  };
}

function judgementFor(
  delta: number,
  windows: HitWindows,
): Judgement | undefined {
  const abs = Math.abs(delta);
  if (abs <= windows.window300) {
    return '300';
  }
  if (abs <= windows.window100) {
    return '100';
  }
  if (abs <= windows.window50) {
    return '50';
  }
  return undefined;
}

function sumDeltas(deltas: Int32Array): number {
  let total = 0;
  for (let i = 0; i < deltas.length; i += 1) {
    total += deltas[i] ?? 0;
  }
  return total;
}

// A key press is a rising edge on the keys bitmask: any bit that was
// unset on the previous frame and is set on this one. This ignores
// which specific button was pressed, which is enough to line a press
// up against the nearest hit object.
function extractKeyPressTimes(replay: Replay): number[] {
  const { times, keys } = replay.frames;
  const pressTimes: number[] = [];
  let cumulative = 0;
  let previousKeys = 0;

  for (let i = 0; i < times.length; i += 1) {
    cumulative += times[i] ?? 0;
    const currentKeys = keys[i] ?? 0;
    if ((currentKeys & ~previousKeys) !== 0) {
      pressTimes.push(cumulative);
    }
    previousKeys = currentKeys;
  }

  return pressTimes;
}

// v1 scope: every hit object (circle, slider head, spinner start) is
// judged the same way, against its own start time only. Slider ticks
// and spinner bonus scoring affect accuracy/score but not what a
// combo counter / judgement popup overlay needs to show.
function buildFullTimeline(replay: Replay, osuFileText: string): Timeline {
  const beatmap = parseOsuFile(osuFileText);
  const windows = computeHitWindows(beatmap.overallDifficulty);
  const pressTimes = extractKeyPressTimes(replay);
  const used = new Array<boolean>(pressTimes.length).fill(false);

  const hits: TimelineHit[] = [];
  let combo = 0;

  for (const objectTime of beatmap.hitObjectTimes) {
    let bestIndex = -1;
    let bestDelta = Number.POSITIVE_INFINITY;

    for (let i = 0; i < pressTimes.length; i += 1) {
      if (used[i] === true) {
        continue;
      }
      const delta = (pressTimes[i] ?? 0) - objectTime;
      if (Math.abs(delta) > windows.window50) {
        continue;
      }
      if (Math.abs(delta) < Math.abs(bestDelta)) {
        bestDelta = delta;
        bestIndex = i;
      }
    }

    if (bestIndex === -1) {
      combo = 0;
      hits.push({
        time: objectTime,
        hitTime: objectTime,
        judgement: 'miss',
        combo,
      });
      continue;
    }

    used[bestIndex] = true;
    const judgement = judgementFor(bestDelta, windows) ?? 'miss';
    combo = judgement === 'miss' ? 0 : combo + 1;
    hits.push({
      time: objectTime,
      hitTime: pressTimes[bestIndex] ?? objectTime,
      judgement,
      combo,
    });
  }

  return { mode: 'full', hits };
}

function buildDegradedTimeline(replay: Replay): DegradedTimeline {
  const durationMs = sumDeltas(replay.frames.times);

  return {
    mode: 'degraded',
    reason: 'beatmap-unavailable',
    combo: [
      { time: 0, combo: 0 },
      { time: durationMs, combo: replay.header.maxCombo },
    ],
  };
}

async function fetchBeatmapFile(
  beatmapId: number,
  deps: BuildTimelineDeps,
): Promise<string | undefined> {
  const response = await deps.fetch(`${BEATMAP_FILE_BASE_URL}/${beatmapId}`);
  if (!response.ok) {
    return undefined;
  }
  return response.text();
}

export async function buildTimelineStage(
  replay: Replay,
  beatmapId: number | undefined,
  deps: BuildTimelineDeps = defaultDeps,
): Promise<Timeline> {
  if (beatmapId === undefined) {
    return buildDegradedTimeline(replay);
  }

  const osuFileText = await fetchBeatmapFile(beatmapId, deps);
  if (osuFileText === undefined) {
    return buildDegradedTimeline(replay);
  }

  return buildFullTimeline(replay, osuFileText);
}
