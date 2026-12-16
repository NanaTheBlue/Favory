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

const INVITE_TTL_MS = 1000 * 60 * 60 * 24 * 7;
export const MAX_ACTIVE_INVITES = 3;

export class PartnerService {
  constructor(
    private readonly partnerRepo: PartnerRepository,
    private readonly favorRepo: FavorRepository
  ) {}

  async createInvite(inviterId: string): Promise<PartnerInvite> {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const invite = await this.partnerRepo.createInvite({
      id: crypto.randomUUID(),
      code: generateInviteCode(),
      inviterId,
      expiresAt: new Date(nowMs + INVITE_TTL_MS).toISOString(),
      nowIso,
      maxActiveInvites: MAX_ACTIVE_INVITES,
    });
    if (!invite) {
      throw new ConflictError(
        `You can have at most ${MAX_ACTIVE_INVITES} active invite links. Revoke one to create another.`,
        'MAX_ACTIVE_INVITES_REACHED'
      );
    }
    return invite;
  }

  async revokeInvite(
    actorUserId: string,
    inviteId: string
  ): Promise<{ revokedInviteId: string }> {
    const revoked = await this.partnerRepo.revokeInvite(inviteId, actorUserId);
    if (!revoked) {
      throw new NotFoundError('Active invite link not found', 'INVITE_NOT_FOUND');
    }
    return { revokedInviteId: inviteId };
  }

  async getInvitePreview(code: string): Promise<InvitePreview> {
    const invite = await this.partnerRepo.findInviteByCode(code);
    if (!invite) {
      throw new NotFoundError('Invite link not found', 'INVITE_NOT_FOUND');
    }

    const isExpired = Date.parse(invite.expires_at) <= Date.now();
    return {
      code: invite.code,
      inviterId: invite.inviter_id,
      inviterDisplayName: invite.inviter_display_name,
      expiresAt: invite.expires_at,
      status: invite.accepted_by_id
        ? 'accepted'
        : isExpired
          ? 'expired'
          : 'active',
    };
  }

  async acceptInvite(
    actorUserId: string,
    code: string
  ): Promise<{ partner: Partner; alreadyPaired: boolean }> {
    const invite = await this.partnerRepo.findInviteByCode(code);
    if (!invite) {
      throw new NotFoundError('Invite link not found', 'INVITE_NOT_FOUND');
    }

    if (invite.inviter_id === actorUserId) {
      throw new BadRequestError(
        'You cannot accept your own invite link',
        'SELF_INVITE_NOT_ALLOWED'
      );
    }

    if (invite.accepted_by_id) {
      if (invite.accepted_by_id === actorUserId) {
        const existingPartner = await this.partnerRepo.findPartner(
          actorUserId,
          invite.inviter_id
        );
        if (existingPartner) {
          return { partner: existingPartner, alreadyPaired: true };
        }
      }
      throw new ConflictError(
        'This invite link has already been used',
        'INVITE_ALREADY_USED'
      );
    }

    if (Date.parse(invite.expires_at) <= Date.now()) {
      throw new BadRequestError('This invite link has expired', 'INVITE_EXPIRED');
    }

    const alreadyPaired = await this.partnerRepo.arePaired(
      actorUserId,
      invite.inviter_id
    );

    const claimed = await this.partnerRepo.claimInvite(
      invite.code,
      actorUserId,
      new Date().toISOString()
    );
    if (!claimed) {
      throw new ConflictError(
        'This invite link is no longer available',
        'INVITE_ALREADY_USED'
      );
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
    return { partners, activeInvites, maxActiveInvites: MAX_ACTIVE_INVITES };
  }

  async removePartner(
    actorUserId: string,
    partnerId: string
  ): Promise<{ removedPartnerId: string }> {
    if (partnerId === actorUserId) {
      throw new BadRequestError(
        'Cannot remove yourself as a partner',
        'INVALID_PARTNER_ID'
      );
    }

    const removed = await this.partnerRepo.removePartnership(actorUserId, partnerId);
    if (!removed) {
      throw new NotFoundError('Partner not found', 'PARTNERSHIP_NOT_FOUND');
    }

    await this.favorRepo.cancelOpenFavorsBetween(actorUserId, partnerId);
    return { removedPartnerId: partnerId };
  }
}
