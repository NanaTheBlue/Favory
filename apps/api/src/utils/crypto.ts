import { sign } from 'hono/jwt';
import { ServiceUnavailableError } from '../errors/app-error';
import type { Bindings } from '../types/env';

// Cloudflare Workers `workerd` enforces a hard maximum of 100,000 PBKDF2 iterations
const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const KEY_BITS = 256;
export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(encoded: string): Uint8Array<ArrayBuffer> | null {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

async function derivePbkdf2(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number
): Promise<Uint8Array<ArrayBuffer>> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations,
    },
    keyMaterial,
    KEY_BITS
  );

  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const derived = await derivePbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toBase64Url(salt)}$${toBase64Url(derived)}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') {
    return false;
  }

  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations <= 0 || iterations > PBKDF2_ITERATIONS) {
    return false;
  }

  const salt = fromBase64Url(parts[2]!);
  const expected = fromBase64Url(parts[3]!);
  if (!salt || !expected) {
    return false;
  }

  const actual = await derivePbkdf2(password, salt, iterations);
  return timingSafeEqualBytes(actual, expected);
}

const DUMMY_SALT = new Uint8Array(SALT_BYTES);
const DUMMY_EXPECTED = new Uint8Array(KEY_BITS / 8);

export async function verifyDummyPassword(password: string): Promise<void> {
  const actual = await derivePbkdf2(password, DUMMY_SALT, PBKDF2_ITERATIONS);
  timingSafeEqualBytes(actual, DUMMY_EXPECTED);
}

export function generateInviteCode(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(16)));
}

export function generateResetToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value)
  );
  return toBase64Url(new Uint8Array(digest));
}

export async function signAccessToken(
  user: { id: string; email: string; tokenVersion: number },
  env: Bindings
): Promise<string> {
  const secret = env.JWT_SECRET?.trim();
  if (!secret) {
    throw new ServiceUnavailableError(
      'JWT_SECRET must be configured to issue access tokens',
      'AUTH_NOT_CONFIGURED'
    );
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload: Record<string, unknown> = {
    sub: user.id,
    email: user.email,
    tv: user.tokenVersion,
    iss: env.JWT_ISSUER?.trim() || 'favory-api',
    aud: env.JWT_AUDIENCE?.trim() || 'favory-web',
    iat: nowSeconds,
    exp: nowSeconds + ACCESS_TOKEN_TTL_SECONDS,
  };

  return sign(payload, secret, 'HS256');
}
