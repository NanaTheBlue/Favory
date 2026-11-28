export interface AuthUser {
  id: string;
  email?: string;
}

export type Bindings = {
  DB: D1Database;
  CORS_ORIGIN?: string;
  JWT_SECRET?: string;
  AUTH_JWKS_URI?: string;
  JWT_ISSUER?: string;
  JWT_AUDIENCE?: string;
  API_RATE_LIMITER?: RateLimit;
  FAVOR_WRITE_RATE_LIMITER?: RateLimit;
};

export type Variables = {
  authUser: AuthUser;
};

export type AppEnv = {
  Bindings: Bindings;
  Variables: Variables;
};
