import { type Context, Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { secureHeaders } from 'hono/secure-headers';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import {
  AppError,
  TooManyRequestsError,
  UnauthorizedError,
} from './errors/app-error';
import { authMiddleware } from './middleware/auth.middleware';
import { rateLimitMiddleware } from './middleware/rate-limit.middleware';
import { authRoutes } from './routes/auth.routes';
import { favorRoutes } from './routes/favor.routes';
import { healthRoutes } from './routes/health.routes';
import { inviteRoutes, partnerRoutes } from './routes/partner.routes';
import type { AppEnv } from './types/env';
import { isOriginAllowed } from './utils/origin';

const app = new Hono<AppEnv>();

const EXPOSED_CORS_HEADERS = ['Idempotency-Replayed', 'Retry-After'];
const PROTECTED_PATHS = [
  '/api/auth/me',
  '/api/partners',
  '/api/partners/*',
  '/api/favors',
  '/api/favors/*',
] as const;

function applyErrorCorsHeaders(c: Context<AppEnv>): void {
  if (!c.req.path.startsWith('/api')) return;

  const origin = c.req.header('Origin');
  if (!origin || !isOriginAllowed(origin, c.env.CORS_ORIGIN)) return;

  c.header('Access-Control-Allow-Origin', origin);
  c.header('Access-Control-Allow-Credentials', 'true');
  c.header('Access-Control-Expose-Headers', EXPOSED_CORS_HEADERS.join(', '));
  c.header('Vary', 'Origin');
}

app.use('*', logger());
app.use(
  '*',
  secureHeaders({
    xFrameOptions: 'DENY',
    crossOriginResourcePolicy: false,
    contentSecurityPolicy: {
      defaultSrc: ["'none'"],
      frameAncestors: ["'none'"],
    },
  })
);

app.use(
  '/api/*',
  cors({
    origin: (origin, c) => {
      if (!origin) return '';
      return isOriginAllowed(origin, c.env.CORS_ORIGIN) ? origin : '';
    },
    credentials: true,
    allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    exposeHeaders: EXPOSED_CORS_HEADERS,
  })
);

// Authenticate protected endpoints before rate limiting so `user:<id>` keying activates
for (const path of PROTECTED_PATHS) {
  app.use(path, authMiddleware);
}

app.use('/api/invites', authMiddleware);
app.use('/api/invites/*', async (c, next) => {
  if (c.req.method === 'GET' || c.req.method === 'OPTIONS') {
    return next();
  }
  return authMiddleware(c, next);
});

app.use('*', rateLimitMiddleware);

const routes = app
  .get('/', (c) =>
    c.json({
      service: 'favory-api',
      status: 'ok',
      endpoints: {
        health: '/api/health',
        auth: '/api/auth',
        invites: '/api/invites',
        partners: '/api/partners',
        favors: '/api/favors',
      },
    })
  )
  .route('/api/health', healthRoutes)
  .route('/api/auth', authRoutes)
  .route('/api/invites', inviteRoutes)
  .route('/api/partners', partnerRoutes)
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

export type { AuthSession, LoginInput, RegisterInput, User } from './types/auth';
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
  UpdatableFavorStatus,
} from './types/favor';
export type { HealthReport } from './types/health';
export type {
  InvitePreview,
  Partner,
  PartnerInvite,
  PartnersOverview,
} from './types/partner';
export type AppType = typeof routes;
export default app;
