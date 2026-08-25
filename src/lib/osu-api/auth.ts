const DEFAULT_TOKEN_URL = 'https://osu.ppy.sh/oauth/token';
const EXPIRY_SAFETY_MARGIN_MS = 30_000;

interface OAuthTokenResponse {
  readonly access_token: string;
  readonly expires_in: number;
}

interface AccessToken {
  readonly value: string;
  readonly expiresAtMs: number;
}

export interface OsuAuthConfig {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly tokenUrl?: string;
}

export interface OsuAuthDeps {
  readonly fetch: typeof fetch;
  readonly now: () => number;
}

const defaultDeps: OsuAuthDeps = {
  fetch: globalThis.fetch,
  now: () => Date.now(),
};

export class OsuAuthError extends Error {
  readonly status: number;

  constructor(status: number, body: string) {
    super(`osu! OAuth token request failed with status ${status}`);
    this.name = 'OsuAuthError';
    this.status = status;
    this.cause = body;
  }
}

export class OsuAuth {
  private readonly config: OsuAuthConfig;
  private readonly deps: OsuAuthDeps;
  private cached: AccessToken | undefined;
  private inFlight: Promise<AccessToken> | undefined;

  constructor(config: OsuAuthConfig, deps: OsuAuthDeps = defaultDeps) {
    this.config = config;
    this.deps = deps;
  }

  async getAccessToken(): Promise<string> {
    const now = this.deps.now();

    if (this.cached !== undefined && this.cached.expiresAtMs > now) {
      return this.cached.value;
    }

    if (this.inFlight === undefined) {
      this.inFlight = this.refresh().finally(() => {
        this.inFlight = undefined;
      });
    }

    const token = await this.inFlight;
    return token.value;
  }

  private async refresh(): Promise<AccessToken> {
    const tokenUrl = this.config.tokenUrl ?? DEFAULT_TOKEN_URL;

    const response = await this.deps.fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        grant_type: 'client_credentials',
        scope: 'public',
      }),
    });

    if (!response.ok) {
      throw new OsuAuthError(response.status, await response.text());
    }

    const payload = (await response.json()) as OAuthTokenResponse;
    const token: AccessToken = {
      value: payload.access_token,
      expiresAtMs:
        this.deps.now() +
        payload.expires_in * 1000 -
        EXPIRY_SAFETY_MARGIN_MS,
    };
    this.cached = token;
    return token;
  }
}
