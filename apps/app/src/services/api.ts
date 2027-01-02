import type {
  AddFavorCommand,
  AppType,
  Favor,
  ForgotPasswordInput,
  InvitePreview,
  LoginInput,
  Partner,
  PartnerInvite,
  PartnersOverview,
  PushPlatform,
  RegisterInput,
  ResetPasswordInput,
  UpdatableFavorStatus,
  UpdateProfileInput,
  User,
} from '@favory/api';
import { hc } from 'hono/client';
import { Platform } from 'react-native';
import { clearAuthToken, getCachedAuthToken, saveAuthToken } from './token-storage';

declare const __DEV__: boolean | undefined;

export type CreateFavorPayload = Omit<AddFavorCommand, 'idempotencyKey'>;

export const IS_WEB = Platform.OS === 'web';
const IS_DEV =
  typeof __DEV__ !== 'undefined'
    ? Boolean(__DEV__)
    : process.env.NODE_ENV !== 'production';

const rawApiUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');
const fallbackApiUrl =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:8787'
    : IS_WEB && typeof window !== 'undefined' && window.location.hostname
      ? `http://${window.location.hostname}:8787`
      : 'http://localhost:8787';

export const isApiUrlConfigured = Boolean(rawApiUrl);
export const API_BASE_URL = rawApiUrl || fallbackApiUrl;

const rawWebUrl = (process.env.EXPO_PUBLIC_WEB_URL ?? '').trim().replace(/\/+$/, '');
export const WEB_APP_URL =
  rawWebUrl && (IS_DEV || rawWebUrl.startsWith('https://'))
    ? rawWebUrl
    : 'https://partnerquest.app';

const BEARER_OPT = IS_WEB ? undefined : { headers: { 'X-Auth-Transport': 'bearer' } };

export const rpc = hc<AppType>(API_BASE_URL, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => {
    if (!IS_DEV && !API_BASE_URL.startsWith('https://')) {
      return Promise.reject(
        new Error('Production builds require an https:// EXPO_PUBLIC_API_URL')
      );
    }
    if (IS_WEB) return fetch(input, { ...init, credentials: 'include' });
    const headers = new Headers(init?.headers);
    const token = getCachedAuthToken();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(input, { ...init, headers });
  },
});

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

let unauthorizedListener: (() => void) | null = null;

export function setUnauthorizedListener(listener: (() => void) | null): void {
  unauthorizedListener = listener;
}

async function throwApiError(
  res: { status: number; json(): Promise<unknown> },
  fallback: string
): Promise<never> {
  let message = fallback;
  try {
    const data = (await res.json()) as { error?: unknown; message?: unknown };
    if (typeof data.error === 'string' && data.error.trim()) message = data.error;
    else if (typeof data.message === 'string' && data.message.trim()) {
      message = data.message;
    }
  } catch {
    // Use fallback message on non-JSON error responses
  }
  throw new ApiError(message, res.status);
}

type OkJson<R> = R extends { status: infer S; json(): Promise<infer T> }
  ? Extract<S, 200 | 201> extends never
    ? never
    : T
  : never;

async function unwrap<
  R extends { ok: boolean; status: number; json(): Promise<unknown> },
>(req: Promise<R>, fallback: string, skipSessionExpiry = false): Promise<OkJson<R>> {
  const res = await req;
  if (!res.ok) {
    if (res.status === 401 && !skipSessionExpiry) {
      unauthorizedListener?.();
    }
    return throwApiError(res, fallback);
  }
  return (await res.json()) as OkJson<R>;
}

async function authenticate(
  sessionPromise: Promise<{ user: User; token?: string }>
): Promise<User> {
  const data = await sessionPromise;
  if (!IS_WEB) {
    if (!data.token) throw new Error('Server did not return a mobile session token');
    await saveAuthToken(data.token);
  }
  return data.user;
}

export function createIdempotencyKey(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    return `mob-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
  }
  throw new Error('Secure random generator is unavailable');
}

export const registerAccount = (input: RegisterInput): Promise<User> =>
  authenticate(
    unwrap(
      rpc.api.auth.register.$post({ json: input }, BEARER_OPT),
      'Failed to create account',
      true
    )
  );

export const loginAccount = (input: LoginInput): Promise<User> =>
  authenticate(
    unwrap(
      rpc.api.auth.login.$post({ json: input }, BEARER_OPT),
      'Failed to sign in',
      true
    )
  );

export const requestPasswordReset = async (
  input: ForgotPasswordInput
): Promise<string> =>
  (
    await unwrap(
      rpc.api.auth['forgot-password'].$post({ json: input }),
      'Could not send password reset email',
      true
    )
  ).message;

export const resetPassword = async (input: ResetPasswordInput): Promise<void> => {
  await unwrap(
    rpc.api.auth['reset-password'].$post({ json: input }),
    'Could not reset password',
    true
  );
};

export async function logoutAccount(): Promise<void> {
  if (IS_WEB) {
    await unwrap(rpc.api.auth.logout.$post(), 'Failed to sign out');
    return;
  }
  try {
    await rpc.api.auth.logout.$post();
  } catch {
    // Offline — still wipe local device token below
  } finally {
    await clearAuthToken();
  }
}

export const fetchCurrentUser = async (): Promise<User> =>
  (await unwrap(rpc.api.auth.me.$get(), 'Session expired')).user;

export const updateProfile = async (input: UpdateProfileInput): Promise<User> =>
  (await unwrap(rpc.api.auth.me.$patch({ json: input }), 'Could not update display name'))
    .user;

export const fetchPartnersOverview = (): Promise<PartnersOverview> =>
  unwrap(rpc.api.partners.$get(), 'Failed to load partners');

export const createPartnerInvite = async (): Promise<PartnerInvite> =>
  (await unwrap(rpc.api.invites.$post(), 'Failed to create invite link')).invite;

export const revokePartnerInvite = async (id: string): Promise<void> => {
  await unwrap(rpc.api.invites[':id'].$delete({ param: { id } }), 'Failed to revoke invite link');
};

export const fetchInvitePreview = async (code: string): Promise<InvitePreview> =>
  (await unwrap(rpc.api.invites[':code'].$get({ param: { code } }), 'Invite link is invalid or expired'))
    .invite;

export const acceptPartnerInvite = (
  code: string
): Promise<{ partner: Partner; alreadyPaired: boolean }> =>
  unwrap(rpc.api.invites[':code'].accept.$post({ param: { code } }), 'Could not accept invite link');

export const removePartner = async (partnerId: string): Promise<void> => {
  await unwrap(
    rpc.api.partners[':partnerId'].$delete({ param: { partnerId } }),
    'Failed to remove partner'
  );
};

export const fetchFavors = async (): Promise<Favor[]> =>
  (await unwrap(rpc.api.favors.$get(), 'Failed to load favors')).favors;

export const createFavor = async (payload: CreateFavorPayload): Promise<Favor> =>
  (
    await unwrap(
      rpc.api.favors.$post(
        { json: payload },
        { headers: { 'Idempotency-Key': createIdempotencyKey() } }
      ),
      'Failed to add favor'
    )
  ).favor;

export const updateFavorStatus = async (
  id: string,
  status: UpdatableFavorStatus,
  note?: string
): Promise<Favor> =>
  (
    await unwrap(
      rpc.api.favors[':id'].status.$patch({
        param: { id },
        json: note ? { status, note } : { status },
      }),
      'Failed to update favor'
    )
  ).favor;

export const registerPushToken = async (
  token: string,
  platform: PushPlatform
): Promise<void> => {
  await unwrap(
    rpc.api['push-tokens'].$post({ json: { token, platform } }),
    'Failed to register push token'
  );
};

export const unregisterPushToken = async (token: string): Promise<void> => {
  await unwrap(
    rpc.api['push-tokens'].$delete({ json: { token } }),
    'Failed to unregister push token'
  );
};
