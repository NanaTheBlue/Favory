import {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
} from '../errors/app-error';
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
  hashPassword,
  signAccessToken,
  verifyDummyPassword,
  verifyPassword,
} from '../utils/crypto';

export class AuthService {
  constructor(private readonly userRepo: UserRepository) {}

  async register(input: RegisterInput, env: Bindings): Promise<AuthSession> {
    const email = input.email.trim().toLowerCase();
    const displayName = input.displayName.trim();

    if (!email) {
      throw new BadRequestError('Email is required', 'INVALID_EMAIL');
    }
    if (!displayName) {
      throw new BadRequestError('Display name is required', 'INVALID_DISPLAY_NAME');
    }
    if (input.password.length < 8) {
      throw new BadRequestError(
        'Password must be at least 8 characters',
        'WEAK_PASSWORD'
      );
    }

    const passwordHash = await hashPassword(input.password);
    const created = await this.userRepo.create({
      id: crypto.randomUUID(),
      email,
      displayName,
      passwordHash,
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
    const email = input.email.trim().toLowerCase();
    const row = await this.userRepo.findByEmail(email);

    if (!row) {
      await verifyDummyPassword(input.password);
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const valid = await verifyPassword(input.password, row.password_hash);
    if (!valid) {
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
  }

  async getCurrentUser(userId: string): Promise<User> {
    const row = await this.userRepo.findById(userId);
    if (!row) {
      throw new UnauthorizedError('Account not found', 'USER_NOT_FOUND');
    }
    return mapUserRow(row);
  }
}
