import type { AppType } from '@favory/api';
import { hc } from 'hono/client';

const configuredApiUrl = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');

export const api = hc<AppType>(configuredApiUrl || window.location.origin, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) =>
    fetch(input, { ...init, credentials: 'include' }),
});

export class ApiClientError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
  }
}

export async function readApiError(
  res: { json(): Promise<unknown> },
  fallback: string
): Promise<string> {
  try {
    const data = (await res.json()) as { error?: unknown; message?: unknown };
    if (typeof data.error === 'string' && data.error.trim()) return data.error;
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    return fallback;
  } catch {
    return fallback;
  }
}

export async function throwApiError(
  res: { status: number; json(): Promise<unknown> },
  fallback: string
): Promise<never> {
  throw new ApiClientError(await readApiError(res, fallback), res.status);
}
