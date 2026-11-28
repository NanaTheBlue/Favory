import { type Context, Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import {
  AppError,
  TooManyRequestsError,
  UnauthorizedError,
} from './errors/app-error';
import { authMiddleware } from './middleware/auth.middleware';
import { rateLimitMiddleware } from './middleware/rate-limit.middleware';
import { favorRoutes } from './routes/favor.routes';
import { healthRoutes } from './routes/health.routes';
import { itemRoutes } from './routes/item.routes';
import type { AppEnv } from './types/env';

const app = new Hono<AppEnv>();

const EXPOSED_CORS_HEADERS = ['Idempotency-Replayed', 'Retry-After'];

function isOriginAllowed(origin: string, configuredOrigins: string | undefined): boolean {
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    return false;
  }

  const allowed = (configuredOrigins ?? 'http://localhost:5173')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  return allowed.some((pattern) => {
    if (pattern === '*') return true;
    if (pattern.startsWith('https://*.')) {
      const hostSuffix = pattern.slice('https://*'.length);
      return (
        parsedOrigin.protocol === 'https:' &&
        parsedOrigin.hostname.endsWith(hostSuffix)
      );
    }
    return origin === pattern;
  });
}

function applyErrorCorsHeaders(c: Context<AppEnv>): void {
  if (!c.req.path.startsWith('/api')) return;

  const origin = c.req.header('Origin');
  if (!origin || !isOriginAllowed(origin, c.env.CORS_ORIGIN)) return;

  c.header('Access-Control-Allow-Origin', origin);
  c.header('Access-Control-Expose-Headers', EXPOSED_CORS_HEADERS.join(', '));
  c.header('Vary', 'Origin');
}

app.use('*', logger());

app.use(
  '/api/*',
  cors({
    origin: (origin, c) => {
      if (!origin) return '';
      return isOriginAllowed(origin, c.env.CORS_ORIGIN) ? origin : '';
    },
    allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    exposeHeaders: EXPOSED_CORS_HEADERS,
  })
);

// Authenticate both `/api/favors` and `/api/favors/*` before rate limiting so `user:<id>` keying activates
app.use('/api/favors', authMiddleware);
app.use('/api/favors/*', authMiddleware);
app.use('*', rateLimitMiddleware);

const routes = app
  .get('/', (c) =>
    c.json({
      service: 'favory-api',
      status: 'ok',
      endpoints: {
        health: '/api/health',
        items: '/api/items',
        favors: '/api/favors',
      },
    })
  )
  .route('/api/health', healthRoutes)
  .route('/api/items', itemRoutes)
  .route('/api/favors', favorRoutes);

app.notFound((c) => {
  applyErrorCorsHeaders(c);
  return c.json({ error: 'Not found', code: 'NOT_FOUND' }, 404);
});

app.onError((err, c) => {
  applyErrorCorsHeaders(c);

  if (err instanceof UnauthorizedError) {
    c.header('WWW-Authenticate', 'Bearer');
  }

  if (err instanceof TooManyRequestsError) {
    c.header('Retry-After', String(err.retryAfterSeconds));
  }

  if (err instanceof AppError) {
    return c.json(
      { error: err.message, code: err.code },
      err.status as ContentfulStatusCode
    );
  }

  console.error('Unhandled worker error:', err);
  return c.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, 500);
});

export type {
  D1DatabaseBinding,
  D1MetaBinding,
  D1PreparedStatementBinding,
  D1ResultBinding,
  RateLimitBinding,
} from './types/cloudflare';
export type { AppEnv, AuthUser, Bindings, Variables } from './types/env';
export type {
  AddFavorCommand,
  AddFavorResult,
  Favor,
  FavorCategory,
  FavorRole,
  FavorStatus,
} from './types/favor';
export type { CreateItemInput, HealthReport, Item, UpdateItemInput } from './types/item';
export type AppType = typeof routes;
export default app;
