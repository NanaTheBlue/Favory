import type { Partner, PartnerInvite } from '@favory/api';
import { useCallback, useEffect, useState } from 'react';
import {
  createPartnerInvite,
  fetchPartnersOverview,
} from '../services/partners.api';

export function buildInviteUrl(code: string): string {
  const url = new URL(window.location.origin);
  url.searchParams.set('invite', code);
  return url.toString();
}

export function usePartners(enabled: boolean) {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [activeInvites, setActiveInvites] = useState<PartnerInvite[]>([]);
  const [loading, setLoading] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reloadPartners = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
    try {
      const overview = await fetchPartnersOverview();
      setPartners(overview.partners);
      setActiveInvites(overview.activeInvites);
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

    let cancelled = false;
    setLoading(true);

    fetchPartnersOverview()
      .then((overview) => {
        if (!cancelled) {
          setPartners(overview.partners);
          setActiveInvites(overview.activeInvites);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load partners'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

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

  const mergeAcceptedPartner = useCallback((partner: Partner) => {
    setPartners((prev) =>
      prev.some((existing) => existing.id === partner.id)
        ? prev
        : [partner, ...prev]
    );
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    partners,
    activeInvites,
    loading,
    creatingInvite,
    error,
    reloadPartners,
    generateInvite,
    mergeAcceptedPartner,
    clearError,
  };
}
