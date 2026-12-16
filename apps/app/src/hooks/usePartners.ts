import type { Partner, PartnerInvite } from '@favory/api';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const [maxActiveInvites, setMaxActiveInvites] = useState(DEFAULT_MAX_ACTIVE_INVITES);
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

  const runMutation = useCallback(
    async <T>(
      action: () => Promise<T>,
      fallback: string,
      onFinally: () => void
    ): Promise<T | null> => {
      requestSeqRef.current += 1;
      setError(null);
      try {
        const result = await action();
        requestSeqRef.current += 1;
        return result;
      } catch (err) {
        setError(err instanceof Error ? err.message : fallback);
        return null;
      } finally {
        onFinally();
      }
    },
    []
  );

  const generateInvite = useCallback(async (): Promise<PartnerInvite | null> => {
    setCreatingInvite(true);
    return runMutation(
      async () => {
        const invite = await createPartnerInvite();
        setActiveInvites((prev) => [invite, ...prev]);
        return invite;
      },
      'Could not create invite',
      () => setCreatingInvite(false)
    );
  }, [runMutation]);

  const revokeInvite = useCallback(
    async (inviteId: string): Promise<boolean> => {
      setRevokingInviteId(inviteId);
      const ok = await runMutation(
        async () => {
          await revokePartnerInvite(inviteId);
          setActiveInvites((prev) => prev.filter((item) => item.id !== inviteId));
          return true;
        },
        'Could not revoke invite',
        () => setRevokingInviteId(null)
      );
      return Boolean(ok);
    },
    [runMutation]
  );

  const mergeAcceptedPartner = useCallback((partner: Partner) => {
    requestSeqRef.current += 1;
    setPartners((prev) =>
      prev.some((existing) => existing.id === partner.id) ? prev : [partner, ...prev]
    );
  }, []);

  const unpairPartner = useCallback(
    async (partnerId: string): Promise<boolean> => {
      setRemovingPartnerId(partnerId);
      const ok = await runMutation(
        async () => {
          await removePartner(partnerId);
          setPartners((prev) => prev.filter((existing) => existing.id !== partnerId));
          return true;
        },
        'Could not remove partner',
        () => setRemovingPartnerId(null)
      );
      return Boolean(ok);
    },
    [runMutation]
  );

  const clearError = useCallback(() => setError(null), []);

  return useMemo(
    () => ({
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
    }),
    [
      partners, activeInvites, maxActiveInvites, loading, creatingInvite,
      revokingInviteId, removingPartnerId, error, reloadPartners,
      generateInvite, revokeInvite, mergeAcceptedPartner, unpairPartner, clearError,
    ]
  );
}
