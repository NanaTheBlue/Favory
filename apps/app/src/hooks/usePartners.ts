import type { Partner, PartnerInvite } from '@favory/api';
import { useCallback, useEffect, useState } from 'react';
import {
  createPartnerInvite,
  fetchPartnersOverview,
  IS_WEB,
  removePartner,
  revokePartnerInvite,
  WEB_APP_URL,
} from '../services/api';

export function buildInviteUrl(code: string): string {
  const base =
    IS_WEB && typeof window !== 'undefined' ? window.location.origin : WEB_APP_URL;
  return `${base}/?invite=${encodeURIComponent(code)}`;
}

export function usePartners(enabled: boolean) {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [activeInvites, setActiveInvites] = useState<PartnerInvite[]>([]);
  const [loading, setLoading] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [revokingInviteId, setRevokingInviteId] = useState<string | null>(null);
  const [removingPartnerId, setRemovingPartnerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reloadPartners = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const overview = await fetchPartnersOverview();
      setPartners(overview.partners);
      setActiveInvites(overview.activeInvites);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load partners');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setPartners([]);
      setActiveInvites([]);
      return;
    }
    void reloadPartners();
  }, [enabled, reloadPartners]);

  const generateInvite = useCallback(async (): Promise<PartnerInvite | null> => {
    setCreatingInvite(true);
    setError(null);
    try {
      const invite = await createPartnerInvite();
      setActiveInvites((prev) => [invite, ...prev]);
      return invite;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create invite');
      return null;
    } finally {
      setCreatingInvite(false);
    }
  }, []);

  const revokeInvite = useCallback(async (inviteId: string): Promise<boolean> => {
    setRevokingInviteId(inviteId);
    setError(null);
    try {
      await revokePartnerInvite(inviteId);
      setActiveInvites((prev) => prev.filter((item) => item.id !== inviteId));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not revoke invite');
      return false;
    } finally {
      setRevokingInviteId(null);
    }
  }, []);

  const mergeAcceptedPartner = useCallback((partner: Partner) => {
    setPartners((prev) =>
      prev.some((existing) => existing.id === partner.id) ? prev : [partner, ...prev]
    );
  }, []);

  const unpairPartner = useCallback(async (partnerId: string): Promise<boolean> => {
    setRemovingPartnerId(partnerId);
    setError(null);
    try {
      await removePartner(partnerId);
      setPartners((prev) => prev.filter((existing) => existing.id !== partnerId));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove partner');
      return false;
    } finally {
      setRemovingPartnerId(null);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    partners,
    activeInvites,
    loading,
    creatingInvite,
    revokingInviteId,
    removingPartnerId,
    error,
    reloadPartners,
    generateInvite,
    revokeInvite,
    mergeAcceptedPartner,
    unpairPartner,
    clearError,
  };
}
