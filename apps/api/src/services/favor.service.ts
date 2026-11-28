import {
  BadRequestError,
  ConflictError,
} from '../errors/app-error';
import type { FavorRepository } from '../repositories/favor.repository';
import type {
  AddFavorCommand,
  AddFavorResult,
  Favor,
  FavorCategory,
} from '../types/favor';

function normalizeDueAt(dueAt: string | undefined): string | null {
  if (dueAt === undefined) return null;
  const timestamp = Date.parse(dueAt);
  if (!Number.isFinite(timestamp)) {
    throw new BadRequestError('Invalid dueAt timestamp', 'INVALID_DUE_AT');
  }
  return new Date(timestamp).toISOString();
}

function matchesReplayPayload(
  existing: Favor,
  expected: {
    requesterId: string;
    recipientId: string;
    title: string;
    description: string;
    category: FavorCategory;
    dueAt: string | null;
  }
): boolean {
  return (
    existing.requesterId === expected.requesterId &&
    existing.recipientId === expected.recipientId &&
    existing.title === expected.title &&
    existing.description === expected.description &&
    existing.category === expected.category &&
    existing.dueAt === expected.dueAt
  );
}

export class FavorService {
  constructor(private readonly favorRepo: FavorRepository) {}

  async addFavor(
    actorUserId: string,
    command: AddFavorCommand
  ): Promise<AddFavorResult> {
    const partnerId = command.partnerId.trim();
    const title = command.title.trim();
    const description = command.description.trim();
    const idempotencyKey = command.idempotencyKey?.trim() || null;

    if (!partnerId) {
      throw new BadRequestError('partnerId is required', 'INVALID_PARTNER_ID');
    }
    if (partnerId === actorUserId) {
      throw new BadRequestError(
        'Cannot create a favor with yourself',
        'SELF_FAVOR_NOT_ALLOWED'
      );
    }
    if (!title) {
      throw new BadRequestError('Title is required', 'INVALID_TITLE');
    }

    const dueAt = normalizeDueAt(command.dueAt);
    const requesterId = command.role === 'request' ? actorUserId : partnerId;
    const recipientId = command.role === 'request' ? partnerId : actorUserId;

    const expectedPayload = {
      requesterId,
      recipientId,
      title,
      description,
      category: command.category,
      dueAt,
    };

    if (idempotencyKey) {
      const existing = await this.favorRepo.findByIdempotencyKey(
        actorUserId,
        idempotencyKey
      );
      if (existing) {
        if (!matchesReplayPayload(existing, expectedPayload)) {
          throw new ConflictError(
            'Idempotency-Key was already used with a different payload',
            'IDEMPOTENCY_CONFLICT'
          );
        }
        return { favor: existing, replayed: true };
      }
    }

    const result = await this.favorRepo.create({
      id: crypto.randomUUID(),
      createdById: actorUserId,
      ...expectedPayload,
      idempotencyKey,
    });

    if (!result.created) {
      if (!matchesReplayPayload(result.favor, expectedPayload)) {
        throw new ConflictError(
          'Idempotency-Key was already used with a different payload',
          'IDEMPOTENCY_CONFLICT'
        );
      }
      return { favor: result.favor, replayed: true };
    }

    return { favor: result.favor, replayed: false };
  }
}
