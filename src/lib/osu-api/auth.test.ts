import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OsuAuth } from './auth.ts';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('concurrent getAccessToken calls trigger a single refresh', async () => {
  let fetchCalls = 0;

  const auth = new OsuAuth(
    { clientId: 'id', clientSecret: 'secret' },
    {
      fetch: async () => {
        fetchCalls += 1;
        return jsonResponse(200, {
          access_token: 'token-1',
          expires_in: 3600,
        });
      },
      now: () => 0,
    },
  );

  const [tokenA, tokenB] = await Promise.all([
    auth.getAccessToken(),
    auth.getAccessToken(),
  ]);

  assert.equal(fetchCalls, 1);
  assert.equal(tokenA, 'token-1');
  assert.equal(tokenB, 'token-1');
});

test('getAccessToken refreshes again once the token expired', async () => {
  let fetchCalls = 0;
  let now = 0;

  const auth = new OsuAuth(
    { clientId: 'id', clientSecret: 'secret' },
    {
      fetch: async () => {
        fetchCalls += 1;
        return jsonResponse(200, {
          access_token: `token-${fetchCalls}`,
          expires_in: 60,
        });
      },
      now: () => now,
    },
  );

  const first = await auth.getAccessToken();
  now += 120_000;
  const second = await auth.getAccessToken();

  assert.equal(fetchCalls, 2);
  assert.equal(first, 'token-1');
  assert.equal(second, 'token-2');
});
