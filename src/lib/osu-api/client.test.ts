import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OsuAuth } from './auth.ts';
import { OsuApiClient, OsuApiError } from './client.ts';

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

test('retries on 503 then succeeds', async () => {
  let calls = 0;
  const waits: number[] = [];

  const client = new OsuApiClient(
    makeAuth(),
    { maxRetries: 3 },
    {
      fetch: async () => {
        calls += 1;
        if (calls < 3) {
          return jsonResponse(503, { error: 'unavailable' });
        }
        return jsonResponse(200, {
          id: 1,
          username: 'Arylite',
          country_code: 'RE',
        });
      },
      now: () => 0,
      wait: async (ms) => {
        waits.push(ms);
      },
    },
  );

  const user = await client.getUser(1);

  assert.equal(calls, 3);
  assert.equal(waits.length, 2);
  assert.equal(user.id, 1);
});

test('does not retry on 400', async () => {
  let calls = 0;

  const client = new OsuApiClient(
    makeAuth(),
    {},
    {
      fetch: async () => {
        calls += 1;
        return jsonResponse(400, { error: 'bad request' });
      },
      now: () => 0,
      wait: async () => {
        throw new Error('wait should not be called');
      },
    },
  );

  await assert.rejects(
    client.getUser(1),
    (error: unknown) => {
      assert.ok(error instanceof OsuApiError);
      assert.equal(error.status, 400);
      return true;
    },
  );

  assert.equal(calls, 1);
});
