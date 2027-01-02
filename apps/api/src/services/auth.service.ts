import {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
} from '../errors/app-error';
import type { PushTokenRepository } from '../repositories/push-token.repository';
import type { UserRepository } from '../repositories/user.repository';
import {
  mapUserRow,
  type AuthSession,
  type LoginInput,
  type RegisterInput,
  type User,
} from '../types/auth';
import type { Bindings } from '../types/env';
import {
  generateResetToken,
  hashPassword,
  sha256Base64Url,
  signAccessToken,
  verifyDummyPassword,
  verifyPassword,
} from '../utils/crypto';
import { sendPasswordResetEmail } from './email.service';

const RESET_TOKEN_TTL_MS = 1000 * 60 * 30; // 30 minutes
const RESET_COOLDOWN_MS = 1000 * 60; // 1 reset email per minute per account

function deriveFallbackDisplayName(email: string): string {
  const localPart = email.split('@')[0] ?? '';
  const firstSegment = localPart.split(/[._+-]+/).find(Boolean) ?? '';
  const cleaned = firstSegment.replace(/[^A-Za-z0-9 ]/g, '').trim();
  if (!cleaned) return 'Player';
  return (cleaned.charAt(0).toUpperCase() + cleaned.slice(1)).slice(0, 60);
}

export class AuthService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly pushTokenRepo?: PushTokenRepository
  ) {}

  async register(input: RegisterInput, env: Bindings): Promise<AuthSession> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const providedName = input.displayName?.trim() ?? '';
    const onboardingCompleted = providedName.length > 0;
    const passwordHash = await hashPassword(input.password);
    const created = await this.userRepo.create({
      id: crypto.randomUUID(),
      email: normalizedEmail,
      displayName: onboardingCompleted
        ? providedName
        : deriveFallbackDisplayName(normalizedEmail),
      passwordHash,
      onboardingCompleted,
    });

    if (!created) {
      throw new ConflictError(
        'An account with this email already exists',
        'EMAIL_TAKEN'
      );
    }

    const user = mapUserRow(created);
    const token = await signAccessToken(
      { id: user.id, email: user.email, tokenVersion: created.token_version },
      env
    );
    return { token, user };
  }

  async login(input: LoginInput, env: Bindings): Promise<AuthSession> {
    const row = await this.userRepo.findByEmail(input.email.trim().toLowerCase());
    if (!row) {
      await verifyDummyPassword(input.password);
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    if (!(await verifyPassword(input.password, row.password_hash))) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const user = mapUserRow(row);
    const token = await signAccessToken(
      { id: user.id, email: user.email, tokenVersion: row.token_version },
      env
    );
    return { token, user };
  }

  async logout(userId: string): Promise<void> {
    await this.userRepo.incrementTokenVersion(userId);
    if (this.pushTokenRepo) {
      await this.pushTokenRepo.deleteAllForUser(userId);
    }
  }

  async getCurrentUser(userId: string): Promise<User> {
    const row = await this.userRepo.findById(userId);
    if (!row) {
      throw new UnauthorizedError('Account not found', 'USER_NOT_FOUND');
    }
    return mapUserRow(row);
  }

  async updateDisplayName(userId: string, displayName: string): Promise<User> {
    const updated = await this.userRepo.updateDisplayName(userId, displayName.trim());
    if (!updated) {
      throw new UnauthorizedError('Account not found', 'USER_NOT_FOUND');
    }
    return mapUserRow(updated);
  }

  async requestPasswordReset(email: string, env: Bindings): Promise<void> {
    const user = await this.userRepo.findByEmail(email.trim().toLowerCase());
    if (!user) return;

    const nowMs = Date.now();
    const rawToken = generateResetToken();
    const created = await this.userRepo.replacePasswordResetToken(
      user.id,
      await sha256Base64Url(rawToken),
      new Date(nowMs + RESET_TOKEN_TTL_MS).toISOString(),
      new Date(nowMs).toISOString(),
      new Date(nowMs - RESET_COOLDOWN_MS).toISOString()
    );
    if (!created) return;
    await sendPasswordResetEmail(env, user.email, rawToken);
  }

  async resetPassword(rawToken: string, newPassword: string): Promise<void> {
    const userId = await this.userRepo.claimPasswordResetToken(
      await sha256Base64Url(rawToken.trim()),
      new Date().toISOString()
    );
    const updated =
      userId &&
      (await this.userRepo.updatePassword(userId, await hashPassword(newPassword)));
    if (!updated) {
      throw new BadRequestError(
        'This reset link is invalid or has expired. Request a new one.',
        'INVALID_RESET_TOKEN'
      );
    }

    await this.userRepo.deletePasswordResetTokens(userId);
    if (this.pushTokenRepo) {
      await this.pushTokenRepo.deleteAllForUser(userId);
    }
  }
}
