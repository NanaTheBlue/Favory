import type { Favor, UpdatableFavorStatus } from '@favory/api';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type CreateFavorPayload,
  createFavor,
  fetchFavors,
  updateFavorStatus,
} from '../services/api';

export function useFavors(enabled: boolean) {
  const [favors, setFavors] = useState<Favor[]>([]);
  const [filterPartnerId, setFilterPartnerId] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pendingFavorId, setPendingFavorId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestSeqRef = useRef(0);
  const activeLoadsRef = useRef(0);

  const reloadFavors = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!enabled) return;
      const silent = Boolean(options?.silent);
      const seq = ++requestSeqRef.current;
      if (!silent) {
        activeLoadsRef.current += 1;
        setLoading(true);
      }
      try {
        const nextFavors = await fetchFavors(filterPartnerId || undefined);
        if (seq !== requestSeqRef.current) return;
        setFavors(nextFavors);
        setError(null);
      } catch (err) {
        if (!silent && seq === requestSeqRef.current) {
          setError(err instanceof Error ? err.message : 'Failed to load favors');
        }
      } finally {
        if (!silent) {
          activeLoadsRef.current = Math.max(0, activeLoadsRef.current - 1);
          if (activeLoadsRef.current === 0) setLoading(false);
        }
      }
    },
    [enabled, filterPartnerId]
  );

  useEffect(() => {
    if (!enabled) {
      requestSeqRef.current += 1;
      activeLoadsRef.current = 0;
      setLoading(false);
      setFavors([]);
      return;
    }
    void reloadFavors();
    return () => {
      requestSeqRef.current += 1;
    };
  }, [enabled, reloadFavors]);

  const addFavor = useCallback(async (payload: CreateFavorPayload): Promise<boolean> => {
    requestSeqRef.current += 1;
    setSubmitting(true);
    setError(null);
    try {
      const created = await createFavor(payload);
      requestSeqRef.current += 1;
      setFavors((prev) =>
        prev.some((entry) => entry.id === created.id) ? prev : [created, ...prev]
      );
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add favor');
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const changeFavorStatus = useCallback(
    async (favorId: string, status: UpdatableFavorStatus): Promise<boolean> => {
      requestSeqRef.current += 1;
      setPendingFavorId(favorId);
      setError(null);
      try {
        const updated = await updateFavorStatus(favorId, status);
        requestSeqRef.current += 1;
        setFavors((prev) =>
          prev.map((entry) => (entry.id === updated.id ? updated : entry))
        );
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not update favor status');
        return false;
      } finally {
        setPendingFavorId(null);
      }
    },
    []
  );

  const clearError = useCallback(() => setError(null), []);

  return useMemo(
    () => ({
      favors,
      filterPartnerId,
      setFilterPartnerId,
      loading,
      submitting,
      pendingFavorId,
      error,
      reloadFavors,
      addFavor,
      changeFavorStatus,
      clearError,
    }),
    [
      favors, filterPartnerId, loading, submitting, pendingFavorId,
      error, reloadFavors, addFavor, changeFavorStatus, clearError,
    ]
  );
}
