/**
 * Structural interfaces matching Cloudflare Workers D1 and RateLimit bindings
 * without importing ambient @cloudflare/workers-types globals into frontend consumers.
 */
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
