import type { D1DatabaseBinding, RateLimitBinding } from './cloudflare';

export interface AuthUser {
  id: string;
  email?: string;
}

export type Bindings = {
  DB: D1DatabaseBinding;
  CORS_ORIGIN?: string;
  COOKIE_DOMAIN?: string;
  JWT_SECRET?: string;
  AUTH_JWKS_URI?: string;
  JWT_ISSUER?: string;
  JWT_AUDIENCE?: string;
  API_RATE_LIMITER?: RateLimitBinding;
  AUTH_RATE_LIMITER?: RateLimitBinding;
};

export type Variables = {
  authUser: AuthUser;
};

export type AppEnv = {
  Bindings: Bindings;
  Variables: Variables;
};
