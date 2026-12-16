import type { D1DatabaseBinding } from '../types/env';
import {
  mapPartnerInviteRow,
  mapPartnerRow,
  type InviteDetailsRow,
  type Partner,
  type PartnerInvite,
  type PartnerInviteRow,
  type PartnerRow,
} from '../types/partner';

export interface CreateInviteRecord {
  id: string;
  code: string;
  inviterId: string;
  expiresAt: string;
  nowIso: string;
  maxActiveInvites: number;
}

function canonicalPair(user1Id: string, user2Id: string): [string, string] {
  return user1Id < user2Id ? [user1Id, user2Id] : [user2Id, user1Id];
}

export class PartnerRepository {
  constructor(private readonly db: D1DatabaseBinding) {}

  async createInvite(record: CreateInviteRecord): Promise<PartnerInvite | null> {
    const row = await this.db
      .prepare(
        `INSERT INTO partner_invites (id, code, inviter_id, expires_at)
         SELECT ?, ?, ?, ?
         WHERE (
           SELECT COUNT(*)
           FROM partner_invites
           WHERE inviter_id = ? AND accepted_by_id IS NULL AND expires_at > ?
         ) < ?
         RETURNING id, code, inviter_id, accepted_by_id, expires_at, accepted_at, created_at`
      )
      .bind(
        record.id,
        record.code,
        record.inviterId,
        record.expiresAt,
        record.inviterId,
        record.nowIso,
        record.maxActiveInvites
      )
      .first<PartnerInviteRow>();

    return row ? mapPartnerInviteRow(row) : null;
  }

  findInviteByCode(code: string): Promise<InviteDetailsRow | null> {
    return this.db
      .prepare(
        `SELECT
           i.id,
           i.code,
           i.inviter_id,
           i.accepted_by_id,
           i.expires_at,
           i.accepted_at,
           i.created_at,
           u.display_name AS inviter_display_name
         FROM partner_invites i
         JOIN users u ON u.id = i.inviter_id
         WHERE i.code = ?`
      )
      .bind(code)
      .first<InviteDetailsRow>();
  }

  async listActiveInvitesForUser(
    userId: string,
    nowIso: string
  ): Promise<PartnerInvite[]> {
    const { results } = await this.db
      .prepare(
        `SELECT id, code, inviter_id, accepted_by_id, expires_at, accepted_at, created_at
         FROM partner_invites
         WHERE inviter_id = ? AND accepted_by_id IS NULL AND expires_at > ?
         ORDER BY created_at DESC`
      )
      .bind(userId, nowIso)
      .all<PartnerInviteRow>();

    return (results ?? []).map(mapPartnerInviteRow);
  }

  async claimInvite(
    code: string,
    acceptedById: string,
    nowIso: string
  ): Promise<boolean> {
    const result = await this.db
      .prepare(
        `UPDATE partner_invites
         SET accepted_by_id = ?, accepted_at = ?
         WHERE code = ? AND accepted_by_id IS NULL AND expires_at > ?`
      )
      .bind(acceptedById, nowIso, code, nowIso)
      .run();

    return (result.meta.changes ?? 0) > 0;
  }

  async revokeInvite(inviteId: string, inviterId: string): Promise<boolean> {
    const result = await this.db
      .prepare(
        `DELETE FROM partner_invites
         WHERE id = ? AND inviter_id = ? AND accepted_by_id IS NULL`
      )
      .bind(inviteId, inviterId)
      .run();

    return (result.meta.changes ?? 0) > 0;
  }

  async findPartner(
    actorUserId: string,
    partnerUserId: string
  ): Promise<Partner | null> {
    if (actorUserId === partnerUserId) return null;
    const [userAId, userBId] = canonicalPair(actorUserId, partnerUserId);

    const row = await this.db
      .prepare(
        `SELECT
           p.id AS partnership_id,
           u.id AS partner_id,
           u.display_name AS partner_display_name,
           u.email AS partner_email,
           p.created_at AS paired_at
         FROM partnerships p
         JOIN users u ON u.id = ?
         WHERE p.user_a_id = ? AND p.user_b_id = ?`
      )
      .bind(partnerUserId, userAId, userBId)
      .first<PartnerRow>();

    return row ? mapPartnerRow(row) : null;
  }

  async ensurePartnership(
    actorUserId: string,
    partnerUserId: string
  ): Promise<Partner | null> {
    const [userAId, userBId] = canonicalPair(actorUserId, partnerUserId);

    await this.db
      .prepare(
        `INSERT OR IGNORE INTO partnerships (id, user_a_id, user_b_id)
         VALUES (?, ?, ?)`
      )
      .bind(crypto.randomUUID(), userAId, userBId)
      .run();

    return this.findPartner(actorUserId, partnerUserId);
  }

  async removePartnership(user1Id: string, user2Id: string): Promise<boolean> {
    if (user1Id === user2Id) return false;
    const [userAId, userBId] = canonicalPair(user1Id, user2Id);
    const result = await this.db
      .prepare(`DELETE FROM partnerships WHERE user_a_id = ? AND user_b_id = ?`)
      .bind(userAId, userBId)
      .run();

    return (result.meta.changes ?? 0) > 0;
  }

  async arePaired(user1Id: string, user2Id: string): Promise<boolean> {
    if (user1Id === user2Id) return false;
    const [userAId, userBId] = canonicalPair(user1Id, user2Id);
    const row = await this.db
      .prepare(
        `SELECT 1 AS ok FROM partnerships WHERE user_a_id = ? AND user_b_id = ?`
      )
      .bind(userAId, userBId)
      .first<{ ok: number }>();

    return row?.ok === 1;
  }

  async listPartnersForUser(userId: string): Promise<Partner[]> {
    const { results } = await this.db
      .prepare(
        `SELECT
           p.id AS partnership_id,
           u.id AS partner_id,
           u.display_name AS partner_display_name,
           u.email AS partner_email,
           p.created_at AS paired_at
         FROM partnerships p
         JOIN users u
           ON u.id = CASE WHEN p.user_a_id = ? THEN p.user_b_id ELSE p.user_a_id END
         WHERE p.user_a_id = ? OR p.user_b_id = ?
         ORDER BY p.created_at DESC`
      )
      .bind(userId, userId, userId)
      .all<PartnerRow>();

    return (results ?? []).map(mapPartnerRow);
  }
}
