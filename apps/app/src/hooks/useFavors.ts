import type { Favor, UpdatableFavorStatus } from '@favory/api';
import { useCallback, useEffect, useState } from 'react';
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

  const reloadFavors = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      setFavors(await fetchFavors(filterPartnerId || undefined));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load favors');
    } finally {
      setLoading(false);
    }
  }, [enabled, filterPartnerId]);

  useEffect(() => {
    if (!enabled) {
      setFavors([]);
      return;
    }
    void reloadFavors();
  }, [enabled, reloadFavors]);

  const addFavor = useCallback(async (payload: CreateFavorPayload): Promise<boolean> => {
    setSubmitting(true);
    setError(null);
    try {
      const created = await createFavor(payload);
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
      setPendingFavorId(favorId);
      setError(null);
      try {
        const updated = await updateFavorStatus(favorId, status);
        setFavors((prev) =>
          prev.map((entry) => (entry.id === updated.id ? updated : entry))
        );
        return true;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Could not update favor status'
        );
        return false;
      } finally {
        setPendingFavorId(null);
      }
    },
    []
  );

  const clearError = useCallback(() => setError(null), []);

  return {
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
  };
}
