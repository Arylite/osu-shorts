import type { OsuAuth } from './auth.ts';

const DEFAULT_BASE_URL = 'https://osu.ppy.sh/api/v2';
const DEFAULT_CACHE_TTL_MS = 60_000;
const DEFAULT_MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 250;

export interface OsuBeatmap {
  readonly id: number;
  readonly beatmapset_id: number;
  readonly version: string;
  readonly difficulty_rating: number;
  readonly mode: string;
  readonly status: string;
}

export interface OsuScore {
  readonly id: number;
  readonly beatmap_id: number;
  readonly user_id: number;
  readonly accuracy: number;
  readonly max_combo: number;
  readonly mods: string[];
  readonly rank: string;
}

export interface OsuUser {
  readonly id: number;
  readonly username: string;
  readonly country_code: string;
}

export interface OsuClientConfig {
  readonly baseUrl?: string;
  readonly cacheTtlMs?: number;
  readonly maxRetries?: number;
}

export interface OsuClientDeps {
  readonly fetch: typeof fetch;
  readonly now: () => number;
  readonly wait: (ms: number) => Promise<void>;
}

const defaultDeps: OsuClientDeps = {
  fetch: globalThis.fetch,
  now: () => Date.now(),
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

export class OsuApiError extends Error {
  readonly status: number;

  constructor(status: number, body: string) {
    super(`osu! API request failed with status ${status}`);
    this.name = 'OsuApiError';
    this.status = status;
    this.cause = body;
  }
}

interface CacheEntry<T> {
  readonly value: T;
  readonly expiresAtMs: number;
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

export class OsuApiClient {
  private readonly auth: OsuAuth;
  private readonly baseUrl: string;
  private readonly cacheTtlMs: number;
  private readonly maxRetries: number;
  private readonly deps: OsuClientDeps;
  private readonly cache = new Map<string, CacheEntry<unknown>>();

  constructor(
    auth: OsuAuth,
    config: OsuClientConfig = {},
    deps: OsuClientDeps = defaultDeps,
  ) {
    this.auth = auth;
    this.baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;
    this.cacheTtlMs = config.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
    this.maxRetries = config.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.deps = deps;
  }

  async getBeatmap(id: number, cacheTtlMs?: number): Promise<OsuBeatmap> {
    return this.getCached(`beatmap:${id}`, cacheTtlMs, () =>
      this.request<OsuBeatmap>(`/beatmaps/${id}`),
    );
  }

  async getScore(id: number, cacheTtlMs?: number): Promise<OsuScore> {
    return this.getCached(`score:${id}`, cacheTtlMs, () =>
      this.request<OsuScore>(`/scores/${id}`),
    );
  }

  async getUser(id: number, cacheTtlMs?: number): Promise<OsuUser> {
    return this.getCached(`user:${id}`, cacheTtlMs, () =>
      this.request<OsuUser>(`/users/${id}`),
    );
  }

  private async getCached<T>(
    key: string,
    cacheTtlMs: number | undefined,
    fetcher: () => Promise<T>,
  ): Promise<T> {
    const now = this.deps.now();
    const cached = this.cache.get(key);

    if (cached !== undefined && cached.expiresAtMs > now) {
      return cached.value as T;
    }

    const value = await fetcher();
    const ttl = cacheTtlMs ?? this.cacheTtlMs;
    this.cache.set(key, { value, expiresAtMs: now + ttl });
    return value;
  }

  private async request<T>(path: string): Promise<T> {
    const token = await this.auth.getAccessToken();
    let attempt = 0;

    for (;;) {
      const response = await this.deps.fetch(`${this.baseUrl}${path}`, {
        headers: {
          authorization: `Bearer ${token}`,
          accept: 'application/json',
        },
      });

      if (response.ok) {
        return (await response.json()) as T;
      }

      const canRetry =
        isRetryableStatus(response.status) && attempt < this.maxRetries;
      if (!canRetry) {
        throw new OsuApiError(response.status, await response.text());
      }

      await this.deps.wait(RETRY_BASE_DELAY_MS * 2 ** attempt);
      attempt += 1;
    }
  }
}
