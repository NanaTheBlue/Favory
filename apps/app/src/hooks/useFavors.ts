import type { Favor, UpdatableFavorStatus } from '@favory/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import {
  type CreateFavorPayload,
  createFavor,
  fetchFavors,
  updateFavorStatus,
} from '../services/api';
import { getErrorMessage, queryKeys } from '../services/query-client';

const EMPTY_FAVORS: Favor[] = [];

export function useFavors(enabled: boolean) {
  const queryClient = useQueryClient();
  const [filterPartnerId, setFilterPartnerId] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [dismissedErrorAt, setDismissedErrorAt] = useState(0);

  const activeQueryKey = queryKeys.favors(filterPartnerId || undefined);

  const favorsQuery = useQuery({
    queryKey: activeQueryKey,
    queryFn: () => fetchFavors(filterPartnerId || undefined),
    enabled,
  });

  const onMutate = () => {
    setActionError(null);
    return queryClient.cancelQueries({ queryKey: queryKeys.favorsAll });
  };

  const addFavorMutation = useMutation({
    mutationFn: createFavor,
    onMutate,
    onSuccess: (created) => {
      queryClient.setQueryData<Favor[]>(queryKeys.favors(), (prev) =>
        prev
          ? prev.some((entry) => entry.id === created.id)
            ? prev
            : [created, ...prev]
          : [created]
      );
      if (filterPartnerId) {
        void queryClient.invalidateQueries({ queryKey: activeQueryKey });
      }
    },
    onError: (err) => setActionError(getErrorMessage(err, 'Could not add favor')),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      favorId,
      status,
    }: {
      favorId: string;
      status: UpdatableFavorStatus;
    }) => updateFavorStatus(favorId, status),
    onMutate,
    onSuccess: (updated) => {
      queryClient.setQueriesData<Favor[]>(
        { queryKey: queryKeys.favorsAll },
        (prev) => prev?.map((entry) => (entry.id === updated.id ? updated : entry))
      );
    },
    onError: (err) => setActionError(getErrorMessage(err, 'Could not update favor status')),
  });

  const reloadFavors = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!enabled) return;
      const silent = Boolean(options?.silent);
      try {
        await favorsQuery.refetch({ throwOnError: !silent });
        if (!silent) setActionError(null);
      } catch (err) {
        if (!silent) setActionError(getErrorMessage(err, 'Failed to load favors'));
      }
    },
    [enabled, favorsQuery.refetch]
  );

  const addFavor = useCallback(
    (payload: CreateFavorPayload) =>
      addFavorMutation.mutateAsync(payload).then(() => true, () => false),
    [addFavorMutation.mutateAsync]
  );

  const changeFavorStatus = useCallback(
    (favorId: string, status: UpdatableFavorStatus) =>
      statusMutation.mutateAsync({ favorId, status }).then(() => true, () => false),
    [statusMutation.mutateAsync]
  );

  const clearError = useCallback(() => {
    setActionError(null);
    setDismissedErrorAt(favorsQuery.errorUpdatedAt);
  }, [favorsQuery.errorUpdatedAt]);

  const initialError =
    enabled &&
    !favorsQuery.data &&
    favorsQuery.error &&
    favorsQuery.errorUpdatedAt > dismissedErrorAt
      ? getErrorMessage(favorsQuery.error, 'Failed to load favors')
      : null;

  const favors = enabled ? (favorsQuery.data ?? EMPTY_FAVORS) : EMPTY_FAVORS;
  const loading = enabled && favorsQuery.isPending;
  const fetching = enabled && favorsQuery.isFetching;
  const dataUpdatedAt = enabled ? favorsQuery.dataUpdatedAt : 0;
  const submitting = addFavorMutation.isPending;
  const pendingFavorId = statusMutation.isPending
    ? statusMutation.variables.favorId
    : null;
  const error = actionError ?? initialError;

  return useMemo(
    () => ({
      favors,
      filterPartnerId,
      setFilterPartnerId,
      loading,
      fetching,
      dataUpdatedAt,
      submitting,
      pendingFavorId,
      error,
      reloadFavors,
      addFavor,
      changeFavorStatus,
      clearError,
    }),
    [
      favors, filterPartnerId, loading, fetching, dataUpdatedAt,
      submitting, pendingFavorId, error, reloadFavors, addFavor,
      changeFavorStatus, clearError,
    ]
  );
}
