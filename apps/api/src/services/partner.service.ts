import {
  BadRequestError,
  ConflictError,
  InternalError,
  NotFoundError,
} from '../errors/app-error';
import type { FavorRepository } from '../repositories/favor.repository';
import type { PartnerRepository } from '../repositories/partner.repository';
import type {
  InvitePreview,
  Partner,
  PartnerInvite,
  PartnersOverview,
} from '../types/partner';
import { generateInviteCode } from '../utils/crypto';

const INVITE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const MAX_ACTIVE_INVITES = 10;

export class PartnerService {
  constructor(
    private readonly partnerRepo: PartnerRepository,
    private readonly favorRepo?: Pick<FavorRepository, 'cancelOpenFavorsBetween'>
  ) {}

  async createInvite(inviterId: string): Promise<PartnerInvite> {
    const nowMs = Date.now();
    const activeInvites = await this.partnerRepo.listActiveInvitesForUser(
      inviterId,
      new Date(nowMs).toISOString()
    );
    if (activeInvites.length >= MAX_ACTIVE_INVITES) {
      throw new ConflictError(
        `You already have ${MAX_ACTIVE_INVITES} active invite links`,
        'MAX_ACTIVE_INVITES_REACHED'
      );
    }

    const expiresAt = new Date(nowMs + INVITE_TTL_MS).toISOString();
    const invite = await this.partnerRepo.createInvite({
      id: crypto.randomUUID(),
      code: generateInviteCode(),
      inviterId,
      expiresAt,
    });

    if (!invite) {
      throw new InternalError('Failed to create invite link', 'INVITE_CREATE_FAILED');
    }

    return invite;
  }

  async getInvitePreview(code: string): Promise<InvitePreview> {
    const trimmedCode = code.trim();
    const invite = await this.partnerRepo.findInviteByCode(trimmedCode);
    if (!invite) {
      throw new NotFoundError('Invite link not found', 'INVITE_NOT_FOUND');
    }

    const isExpired = Date.parse(invite.expires_at) <= Date.now();
    const status = invite.accepted_by_id
      ? 'accepted'
      : isExpired
        ? 'expired'
        : 'active';

    return {
      code: invite.code,
      inviterId: invite.inviter_id,
      inviterDisplayName: invite.inviter_display_name,
      expiresAt: invite.expires_at,
      status,
    };
  }

  async acceptInvite(
    actorUserId: string,
    code: string
  ): Promise<{ partner: Partner; alreadyPaired: boolean }> {
    const trimmedCode = code.trim();
    const invite = await this.partnerRepo.findInviteByCode(trimmedCode);
    if (!invite) {
      throw new NotFoundError('Invite link not found', 'INVITE_NOT_FOUND');
    }

    if (invite.inviter_id === actorUserId) {
      throw new BadRequestError(
        'You cannot accept your own invite link',
        'SELF_INVITE_NOT_ALLOWED'
      );
    }

    const alreadyPaired = await this.partnerRepo.arePaired(
      actorUserId,
      invite.inviter_id
    );

    if (invite.accepted_by_id && invite.accepted_by_id !== actorUserId) {
      throw new ConflictError(
        'This invite link has already been used',
        'INVITE_ALREADY_USED'
      );
    }

    if (!invite.accepted_by_id) {
      if (Date.parse(invite.expires_at) <= Date.now()) {
        throw new BadRequestError('This invite link has expired', 'INVITE_EXPIRED');
      }

      const nowIso = new Date().toISOString();
      const claimed = await this.partnerRepo.claimInvite(
        invite.code,
        actorUserId,
        nowIso
      );
      if (!claimed) {
        throw new ConflictError(
          'This invite link is no longer available',
          'INVITE_ALREADY_USED'
        );
      }
    }

    const partner = await this.partnerRepo.ensurePartnership(
      actorUserId,
      invite.inviter_id
    );
    if (!partner) {
      throw new InternalError('Failed to link partner', 'PARTNERSHIP_CREATE_FAILED');
    }

    return { partner, alreadyPaired };
  }

  async getOverview(userId: string): Promise<PartnersOverview> {
    const nowIso = new Date().toISOString();
    const [partners, activeInvites] = await Promise.all([
      this.partnerRepo.listPartnersForUser(userId),
      this.partnerRepo.listActiveInvitesForUser(userId, nowIso),
    ]);

    return { partners, activeInvites };
  }

  async removePartner(
    actorUserId: string,
    partnerId: string
  ): Promise<{ removedPartnerId: string }> {
    const trimmedPartnerId = partnerId.trim();
    if (!trimmedPartnerId || trimmedPartnerId === actorUserId) {
      throw new BadRequestError(
        'Cannot remove yourself as a partner',
        'INVALID_PARTNER_ID'
      );
    }

    const removed = await this.partnerRepo.removePartnership(
      actorUserId,
      trimmedPartnerId
    );
    if (!removed) {
      throw new NotFoundError('Partner not found', 'PARTNERSHIP_NOT_FOUND');
    }

    if (this.favorRepo) {
      await this.favorRepo.cancelOpenFavorsBetween(actorUserId, trimmedPartnerId);
    }

    return { removedPartnerId: trimmedPartnerId };
  }
}
