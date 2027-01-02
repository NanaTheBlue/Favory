export interface D1MetaBinding {
  changes?: number;
}

export interface D1ResultBinding<T = Record<string, unknown>> {
  results?: T[] | null;
  success: boolean;
  meta: D1MetaBinding;
}

export interface D1PreparedStatementBinding {
  bind(...values: unknown[]): D1PreparedStatementBinding;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1ResultBinding<T>>;
  run<T = Record<string, unknown>>(): Promise<D1ResultBinding<T>>;
}

export interface D1DatabaseBinding {
  prepare(query: string): D1PreparedStatementBinding;
}

export interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface AuthUser {
  id: string;
  email?: string;
}

export type Bindings = {
  DB: D1DatabaseBinding;
  CORS_ORIGIN?: string;
  COOKIE_DOMAIN?: string;
  JWT_SECRET?: string;
  JWT_ISSUER?: string;
  JWT_AUDIENCE?: string;
  WEB_APP_URL?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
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
