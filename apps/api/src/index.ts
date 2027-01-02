import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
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
import {
  ipRateLimitMiddleware,
  userRateLimitMiddleware,
} from './middleware/rate-limit.middleware';
import { authRoutes } from './routes/auth.routes';
import { favorRoutes } from './routes/favor.routes';
import { inviteRoutes, partnerRoutes } from './routes/partner.routes';
import { pushRoutes } from './routes/push.routes';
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
  '/api/push-tokens',
  '/api/push-tokens/*',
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
    origin: (origin, c) =>
      origin && isOriginAllowed(origin, c.env.CORS_ORIGIN) ? origin : '',
    credentials: true,
    allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    exposeHeaders: EXPOSED_CORS_HEADERS,
  })
);

app.use('/api/*', async (c, next) => {
  c.header('Cache-Control', 'no-store');
  await next();
});

app.use(
  '/api/*',
  bodyLimit({
    maxSize: 16 * 1024,
    onError: (c) =>
      c.json(
        { error: 'Request payload too large', code: 'PAYLOAD_TOO_LARGE' },
        413
      ),
  })
);

app.use('*', ipRateLimitMiddleware);

for (const path of PROTECTED_PATHS) {
  app.use(path, authMiddleware);
}

app.use('/api/invites', authMiddleware);
app.use('/api/invites/*', async (c, next) =>
  c.req.method === 'GET' || c.req.method === 'OPTIONS'
    ? next()
    : authMiddleware(c, next)
);

app.use('*', userRateLimitMiddleware);

const routes = app
  .get('/', (c) => c.json({ service: 'favory-api', status: 'ok' }))
  .get('/api/health', async (c) => {
    try {
      const row = await c.env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>();
      const ok = row?.ok === 1;
      return c.json({ status: ok ? 'ok' : 'error' }, ok ? 200 : 503);
    } catch {
      return c.json({ status: 'error' }, 503);
    }
  })
  .route('/api/auth', authRoutes)
  .route('/api/invites', inviteRoutes)
  .route('/api/partners', partnerRoutes)
  .route('/api/favors', favorRoutes)
  .route('/api/push-tokens', pushRoutes);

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
  AuthSession,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
  User,
} from './types/auth';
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
export type {
  InvitePreview,
  Partner,
  PartnerInvite,
  PartnersOverview,
} from './types/partner';
export type { PushPlatform } from './repositories/push-token.repository';
export type AppType = typeof routes;
export default app;
