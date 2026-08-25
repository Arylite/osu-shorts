import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OsuAuth } from '../../lib/osu-api/auth.ts';
import { OsuApiClient } from '../../lib/osu-api/client.ts';
import { fetchStatsStage } from './fetch-stats.ts';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

function makeAuth(): OsuAuth {
  return new OsuAuth(
    { clientId: 'id', clientSecret: 'secret' },
    {
      fetch: async () =>
        jsonResponse(200, { access_token: 'token', expires_in: 3600 }),
      now: () => 0,
    },
  );
}

function makeClient(calls: string[]): OsuApiClient {
  return new OsuApiClient(
    makeAuth(),
    {},
    {
      fetch: async (input) => {
        const url = String(input);
        calls.push(url);
        if (url.includes('/scores/')) {
          return jsonResponse(200, {
            id: 42,
            beatmap_id: 7,
            user_id: 99,
            accuracy: 0.98,
            max_combo: 500,
            mods: ['HD'],
            rank: 'S',
          });
        }
        if (url.includes('/beatmaps/')) {
          return jsonResponse(200, {
            id: 7,
            beatmapset_id: 1,
            version: 'Insane',
            difficulty_rating: 5.5,
            mode: 'osu',
            status: 'ranked',
          });
        }
        if (url.includes('/users/')) {
          return jsonResponse(200, {
            id: 99,
            username: 'tester',
            country_code: 'FR',
          });
        }
        throw new Error(`unexpected url: ${url}`);
      },
      now: () => 0,
      wait: async () => {},
    },
  );
}

test('fetchStatsStage aggregates stats for a known score id', async () => {
  const calls: string[] = [];
  const client = makeClient(calls);

  const stats = await fetchStatsStage(client, 42);

  assert.equal(stats.mode, 'full');
  if (stats.mode === 'full') {
    assert.equal(stats.score.id, 42);
    assert.equal(stats.beatmap.id, 7);
    assert.equal(stats.user.id, 99);
  }
  assert.equal(calls.length, 3);
});

test('fetchStatsStage returns degraded mode without a score id', async () => {
  const calls: string[] = [];
  const client = makeClient(calls);

  const stats = await fetchStatsStage(client, undefined);

  assert.deepEqual(stats, { mode: 'degraded', reason: 'no-score-id' });
  assert.equal(calls.length, 0);
});
