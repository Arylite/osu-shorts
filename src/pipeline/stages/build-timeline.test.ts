import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Replay } from '@voxary/osr-parse';
import { buildTimelineStage } from './build-timeline.ts';

const OSU_FIXTURE = [
  '[Difficulty]',
  'HPDrainRate:5',
  'CircleSize:4',
  'OverallDifficulty:5',
  'ApproachRate:9',
  '',
  '[HitObjects]',
  '256,192,1000,1,0,0:0:0:0:',
  '200,192,2000,1,0,0:0:0:0:',
  '150,192,3000,1,0,0:0:0:0:',
].join('\n');

// Deltas -> cumulative press times: 1000 (exact), 2070 (70ms late),
// 5000 (nowhere near object 3). keys rising edges only.
const FRAME_DELTAS = [1000, 10, 1060, 10, 2920, 10];
const FRAME_KEYS = [1, 0, 1, 0, 1, 0];

function buildReplay(overrides: { maxCombo?: number } = {}): Replay {
  return {
    header: {
      mode: 0,
      version: 20250101,
      beatmapMd5: '',
      playerName: 'tester',
      replayMd5: '',
      count300: 2,
      count100: 1,
      count50: 0,
      countGeki: 0,
      countKatu: 0,
      countMiss: 1,
      score: 100000,
      maxCombo: overrides.maxCombo ?? 2,
      perfect: false,
      mods: 0,
      modsList: [],
      lifeBarGraph: '',
      timestamp: 0n,
      compressedLength: 0,
      scoreId: null,
    },
    frames: {
      times: Int32Array.from(FRAME_DELTAS),
      x: new Float32Array(FRAME_DELTAS.length),
      y: new Float32Array(FRAME_DELTAS.length),
      keys: Uint8Array.from(FRAME_KEYS),
    },
    rngSeed: null,
  };
}

test('buildTimelineStage judges hits against a known fixture', async () => {
  const replay = buildReplay();

  const timeline = await buildTimelineStage(replay, 123, {
    fetch: async () => new Response(OSU_FIXTURE, { status: 200 }),
  });

  assert.equal(timeline.mode, 'full');
  if (timeline.mode !== 'full') {
    return;
  }

  assert.equal(timeline.hits.length, 3);
  assert.deepEqual(timeline.hits[0], {
    time: 1000,
    hitTime: 1000,
    judgement: '300',
    combo: 1,
  });
  assert.deepEqual(timeline.hits[1], {
    time: 2000,
    hitTime: 2070,
    judgement: '100',
    combo: 2,
  });
  assert.deepEqual(timeline.hits[2], {
    time: 3000,
    hitTime: 3000,
    judgement: 'miss',
    combo: 0,
  });
});

test('buildTimelineStage falls back on a simulated 404', async () => {
  const replay = buildReplay({ maxCombo: 42 });

  const timeline = await buildTimelineStage(replay, 123, {
    fetch: async () => new Response('not found', { status: 404 }),
  });

  assert.deepEqual(timeline, {
    mode: 'degraded',
    reason: 'beatmap-unavailable',
    combo: [
      { time: 0, combo: 0 },
      { time: 5010, combo: 42 },
    ],
  });
});

test('buildTimelineStage falls back without a beatmap id', async () => {
  const replay = buildReplay({ maxCombo: 7 });
  let fetchCalls = 0;

  const timeline = await buildTimelineStage(replay, undefined, {
    fetch: async () => {
      fetchCalls += 1;
      return new Response(OSU_FIXTURE, { status: 200 });
    },
  });

  assert.equal(fetchCalls, 0);
  assert.deepEqual(timeline, {
    mode: 'degraded',
    reason: 'beatmap-unavailable',
    combo: [
      { time: 0, combo: 0 },
      { time: 5010, combo: 7 },
    ],
  });
});
