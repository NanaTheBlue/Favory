import type {
  InvitePreview,
  Partner,
  PartnerInvite,
  PartnersOverview,
} from '@favory/api';
import { api, throwApiError } from './client';

export async function fetchPartnersOverview(): Promise<PartnersOverview> {
  const res = await api.api.partners.$get();
  if (!res.ok) return throwApiError(res, 'Failed to load partners');
  return res.json();
}

export async function createPartnerInvite(): Promise<PartnerInvite> {
  const res = await api.api.invites.$post();
  if (!res.ok) return throwApiError(res, 'Failed to create invite link');
  const data = await res.json();
  return data.invite;
}

export async function fetchInvitePreview(code: string): Promise<InvitePreview> {
  const res = await api.api.invites[':code'].$get({ param: { code } });
  if (!res.ok) return throwApiError(res, 'Invite link is invalid or expired');
  const data = await res.json();
  return data.invite;
}

export async function acceptPartnerInvite(
  code: string
): Promise<{ partner: Partner; alreadyPaired: boolean }> {
  const res = await api.api.invites[':code'].accept.$post({ param: { code } });
  if (!res.ok) return throwApiError(res, 'Could not accept invite link');
  return res.json();
}

export async function removePartner(
  partnerId: string
): Promise<{ removedPartnerId: string }> {
  const res = await api.api.partners[':partnerId'].$delete({
    param: { partnerId },
  });
  if (!res.ok) return throwApiError(res, 'Failed to remove partner');
  return res.json();
}
