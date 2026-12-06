import type { Partner, PartnerInvite } from '@favory/api';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createPartnerInvite,
  fetchPartnersOverview,
  IS_WEB,
  removePartner,
  revokePartnerInvite,
  WEB_APP_URL,
} from '../services/api';

const DEFAULT_MAX_ACTIVE_INVITES = 3;

export function buildInviteUrl(code: string): string {
  const base =
    IS_WEB && typeof window !== 'undefined' ? window.location.origin : WEB_APP_URL;
  return `${base}/?invite=${encodeURIComponent(code)}`;
}

export function usePartners(enabled: boolean) {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [activeInvites, setActiveInvites] = useState<PartnerInvite[]>([]);
  const [maxActiveInvites, setMaxActiveInvites] = useState(
    DEFAULT_MAX_ACTIVE_INVITES
  );
  const [loading, setLoading] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [revokingInviteId, setRevokingInviteId] = useState<string | null>(null);
  const [removingPartnerId, setRemovingPartnerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestSeqRef = useRef(0);
  const activeLoadsRef = useRef(0);

  const reloadPartners = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!enabled) return;
      const silent = Boolean(options?.silent);
      const seq = ++requestSeqRef.current;
      if (!silent) {
        activeLoadsRef.current += 1;
        setLoading(true);
      }
      try {
        const overview = await fetchPartnersOverview();
        if (seq !== requestSeqRef.current) return;
        setPartners(overview.partners);
        setActiveInvites(overview.activeInvites);
        if (typeof overview.maxActiveInvites === 'number') {
          setMaxActiveInvites(overview.maxActiveInvites);
        }
        setError(null);
      } catch (err) {
        if (!silent && seq === requestSeqRef.current) {
          setError(err instanceof Error ? err.message : 'Failed to load partners');
        }
      } finally {
        if (!silent) {
          activeLoadsRef.current = Math.max(0, activeLoadsRef.current - 1);
          if (activeLoadsRef.current === 0) setLoading(false);
        }
      }
    },
    [enabled]
  );

  useEffect(() => {
    if (!enabled) {
      requestSeqRef.current += 1;
      activeLoadsRef.current = 0;
      setLoading(false);
      setPartners([]);
      setActiveInvites([]);
      setMaxActiveInvites(DEFAULT_MAX_ACTIVE_INVITES);
      return;
    }
    void reloadPartners();
    return () => {
      requestSeqRef.current += 1;
    };
  }, [enabled, reloadPartners]);

  const generateInvite = useCallback(async (): Promise<PartnerInvite | null> => {
    requestSeqRef.current += 1;
    setCreatingInvite(true);
    setError(null);
    try {
      const invite = await createPartnerInvite();
      requestSeqRef.current += 1;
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
    requestSeqRef.current += 1;
    setRevokingInviteId(inviteId);
    setError(null);
    try {
      await revokePartnerInvite(inviteId);
      requestSeqRef.current += 1;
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
    requestSeqRef.current += 1;
    setPartners((prev) =>
      prev.some((existing) => existing.id === partner.id) ? prev : [partner, ...prev]
    );
  }, []);

  const unpairPartner = useCallback(async (partnerId: string): Promise<boolean> => {
    requestSeqRef.current += 1;
    setRemovingPartnerId(partnerId);
    setError(null);
    try {
      await removePartner(partnerId);
      requestSeqRef.current += 1;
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
    maxActiveInvites,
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
