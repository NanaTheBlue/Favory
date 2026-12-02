import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  InternalError,
  NotFoundError,
} from '../errors/app-error';
import type { FavorRepository } from '../repositories/favor.repository';
import type { PartnerRepository } from '../repositories/partner.repository';
import type {
  AddFavorCommand,
  AddFavorResult,
  Favor,
  FavorCategory,
  UpdatableFavorStatus,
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
  constructor(
    private readonly favorRepo: FavorRepository,
    private readonly partnerRepo: PartnerRepository
  ) {}

  listFavors(actorUserId: string, partnerId?: string): Promise<Favor[]> {
    const normalizedPartnerId = partnerId?.trim() || undefined;
    return this.favorRepo.listForUser(actorUserId, normalizedPartnerId);
  }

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

    const isPaired = await this.partnerRepo.arePaired(actorUserId, partnerId);
    if (!isPaired) {
      throw new ForbiddenError(
        'You must pair with this partner via an invite link before adding favors',
        'NOT_PAIRED'
      );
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

  async updateFavorStatus(
    actorUserId: string,
    favorId: string,
    nextStatus: UpdatableFavorStatus
  ): Promise<Favor> {
    const favor = await this.favorRepo.findById(favorId);
    if (!favor) {
      throw new NotFoundError('Favor not found', 'FAVOR_NOT_FOUND');
    }

    const isRequester = favor.requesterId === actorUserId;
    const isRecipient = favor.recipientId === actorUserId;
    if (!isRequester && !isRecipient) {
      throw new ForbiddenError('You do not have access to this favor', 'FORBIDDEN');
    }

    const stillPaired = await this.partnerRepo.arePaired(
      favor.requesterId,
      favor.recipientId
    );
    if (!stillPaired) {
      throw new ForbiddenError(
        'You are no longer paired with this partner',
        'NOT_PAIRED'
      );
    }

    if (
      favor.status === 'completed' ||
      favor.status === 'declined' ||
      favor.status === 'cancelled'
    ) {
      throw new ConflictError(
        `Favor is already ${favor.status}`,
        'FAVOR_ALREADY_FINALIZED'
      );
    }

    if ((nextStatus === 'accepted' || nextStatus === 'declined') && !isRecipient) {
      throw new ForbiddenError(
        'Only the recipient can accept or decline a favor',
        'FORBIDDEN_STATUS_TRANSITION'
      );
    }

    if ((nextStatus === 'accepted' || nextStatus === 'declined') && favor.status !== 'pending') {
      throw new ConflictError(
        'Only pending favors can be accepted or declined',
        'INVALID_STATUS_TRANSITION'
      );
    }

    if (nextStatus === 'cancelled' && !isRequester) {
      throw new ForbiddenError(
        'Only the requester can cancel a favor',
        'FORBIDDEN_STATUS_TRANSITION'
      );
    }

    if (nextStatus === 'completed' && favor.status !== 'accepted') {
      throw new ConflictError(
        'Favor must be accepted before it can be completed',
        'INVALID_STATUS_TRANSITION'
      );
    }

    const updated = await this.favorRepo.updateStatus(favorId, nextStatus);
    if (!updated) {
      throw new InternalError('Failed to update favor status', 'FAVOR_UPDATE_FAILED');
    }

    return updated;
  }
}
