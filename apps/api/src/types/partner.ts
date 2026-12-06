export interface PartnerRow {
  partnership_id: string;
  partner_id: string;
  partner_display_name: string;
  partner_email: string;
  paired_at: string;
}

export interface Partner {
  partnershipId: string;
  id: string;
  displayName: string;
  email: string;
  pairedAt: string;
}

export interface PartnerInviteRow {
  id: string;
  code: string;
  inviter_id: string;
  accepted_by_id: string | null;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
}

export interface PartnerInvite {
  id: string;
  code: string;
  inviterId: string;
  expiresAt: string;
  createdAt: string;
}

export interface InviteDetailsRow extends PartnerInviteRow {
  inviter_display_name: string;
}

export interface InvitePreview {
  code: string;
  inviterId: string;
  inviterDisplayName: string;
  expiresAt: string;
  status: 'active' | 'expired' | 'accepted';
}

export interface PartnersOverview {
  partners: Partner[];
  activeInvites: PartnerInvite[];
  maxActiveInvites: number;
}

function maskEmail(email: string): string {
  const atIndex = email.indexOf('@');
  if (atIndex <= 0) return '***';
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  const visiblePrefix = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${visiblePrefix}***@${domain}`;
}

export function mapPartnerRow(row: PartnerRow): Partner {
  return {
    partnershipId: row.partnership_id,
    id: row.partner_id,
    displayName: row.partner_display_name,
    email: maskEmail(row.partner_email),
    pairedAt: row.paired_at,
  };
}

export function mapPartnerInviteRow(row: PartnerInviteRow): PartnerInvite {
  return {
    id: row.id,
    code: row.code,
    inviterId: row.inviter_id,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
  };
}
