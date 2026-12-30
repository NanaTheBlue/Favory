import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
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

  listFavors(actorUserId: string): Promise<Favor[]> {
    return this.favorRepo.listForUser(actorUserId);
  }

  async addFavor(
    actorUserId: string,
    command: AddFavorCommand
  ): Promise<AddFavorResult> {
    const partnerId = command.partnerId.trim();
    if (partnerId === actorUserId) {
      throw new BadRequestError(
        'Cannot create a favor with yourself',
        'SELF_FAVOR_NOT_ALLOWED'
      );
    }

    if (!(await this.partnerRepo.arePaired(actorUserId, partnerId))) {
      throw new ForbiddenError(
        'You must pair with this partner via an invite link before adding favors',
        'NOT_PAIRED'
      );
    }

    const dueAt = command.dueAt ? new Date(Date.parse(command.dueAt)).toISOString() : null;
    const expectedPayload = {
      requesterId: command.role === 'request' ? actorUserId : partnerId,
      recipientId: command.role === 'request' ? partnerId : actorUserId,
      title: command.title.trim(),
      description: command.description.trim(),
      category: command.category,
      dueAt,
    };

    const idempotencyKey = command.idempotencyKey?.trim() || null;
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

    if (!result.created && !matchesReplayPayload(result.favor, expectedPayload)) {
      throw new ConflictError(
        'Idempotency-Key was already used with a different payload',
        'IDEMPOTENCY_CONFLICT'
      );
    }

    return { favor: result.favor, replayed: !result.created };
  }

  async updateFavorStatus(
    actorUserId: string,
    favorId: string,
    nextStatus: UpdatableFavorStatus,
    note?: string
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

    if (!(await this.partnerRepo.arePaired(favor.requesterId, favor.recipientId))) {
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

    if (
      (nextStatus === 'accepted' || nextStatus === 'declined') &&
      favor.status !== 'pending'
    ) {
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

    const trimmedNote = note?.trim();
    const updated = await this.favorRepo.updateStatus(
      favorId,
      favor.status,
      nextStatus,
      trimmedNote ? { text: trimmedNote, byId: actorUserId } : null
    );
    if (!updated) {
      throw new ConflictError(
        'Favor status was already updated. Refresh and try again.',
        'FAVOR_STATUS_CONFLICT'
      );
    }
    return updated;
  }
}
