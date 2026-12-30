import type {
  Favor,
  PartnersOverview,
  UpdatableFavorStatus,
} from '@favory/api';
import {
  focusManager,
  MutationCache,
  QueryCache,
  QueryClient,
  useIsFetching,
  useIsMutating,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  createFavor,
  createPartnerInvite,
  fetchFavors,
  fetchPartnersOverview,
  removePartner,
  revokePartnerInvite,
  updateFavorStatus,
} from './api';

const SYNC_INTERVAL_MS = 25_000;
const DEFAULT_MAX_ACTIVE_INVITES = 3;
const EMPTY_PARTNERS: PartnersOverview['partners'] = [];
const EMPTY_INVITES: PartnersOverview['activeInvites'] = [];
const EMPTY_FAVORS: Favor[] = [];

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: { localError?: boolean };
  }
}

export const getErrorMessage = (err: unknown, fallback: string): string =>
  err instanceof Error && err.message ? err.message : fallback;

const isUnauthorized = (err: unknown): boolean =>
  err instanceof ApiError && err.status === 401;

let workspaceError: string | null = null;
const errorListeners = new Set<() => void>();

export function setWorkspaceError(next: string | null): void {
  if (workspaceError === next) return;
  workspaceError = next;
  errorListeners.forEach((fn) => fn());
}

export const clearWorkspaceError = (): void => setWorkspaceError(null);

export const useWorkspaceError = (): string | null =>
  useSyncExternalStore(
    (fn) => {
      errorListeners.add(fn);
      return () => errorListeners.delete(fn);
    },
    () => workspaceError
  );

export const queryKeys = {
  workspace: ['workspace'] as const,
  partnersAll: ['workspace', 'partners'] as const,
  partners: (userId: string) => ['workspace', 'partners', userId] as const,
  favorsAll: ['workspace', 'favors'] as const,
  favors: (userId: string) => ['workspace', 'favors', userId] as const,
  invitePreview: (code: string) => ['invitePreview', code] as const,
};

if (Platform.OS !== 'web') {
  focusManager.setEventListener((handleFocus) => {
    const sub = AppState.addEventListener('change', (state) => {
      handleFocus(state === 'active');
    });
    return () => sub.remove();
  });
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (err, query) => {
      if (
        !isUnauthorized(err) &&
        query.state.data === undefined &&
        query.queryKey[0] === 'workspace'
      ) {
        setWorkspaceError(getErrorMessage(err, 'Failed to load workspace'));
      }
    },
  }),
  mutationCache: new MutationCache({
    onMutate: (_vars, mutation) => {
      if (!mutation.options.meta?.localError) clearWorkspaceError();
    },
    onError: (err, _vars, _ctx, mutation) => {
      if (!isUnauthorized(err) && !mutation.options.meta?.localError) {
        setWorkspaceError(getErrorMessage(err, 'Request failed'));
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 3_000,
      retry: (failureCount, err) => !isUnauthorized(err) && failureCount < 1,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

const invalidate = (queryKey: readonly unknown[]) => () =>
  queryClient.invalidateQueries({ queryKey });

export const syncWorkspaceSilent = (): Promise<void> =>
  queryClient.invalidateQueries({ queryKey: queryKeys.workspace });

function useWorkspaceUserId(): string | null {
  const { user } = useAuth();
  return user && !user.needsDisplayName ? user.id : null;
}

function usePollingQuery<T>(
  buildKey: (userId: string) => readonly unknown[],
  queryFn: () => Promise<T>
) {
  const userId = useWorkspaceUserId();
  const enabled = Boolean(userId);
  const refetchInterval = useIsMutating() > 0 ? false : SYNC_INTERVAL_MS;
  const query = useQuery({
    queryKey: buildKey(userId ?? 'anon'),
    queryFn,
    enabled,
    refetchInterval,
  });
  return { data: enabled ? query.data : undefined, loading: enabled && query.isPending };
}

export function usePartnersQuery() {
  const { data, loading } = usePollingQuery(queryKeys.partners, fetchPartnersOverview);
  return {
    partners: data?.partners ?? EMPTY_PARTNERS,
    activeInvites: data?.activeInvites ?? EMPTY_INVITES,
    maxActiveInvites: data?.maxActiveInvites ?? DEFAULT_MAX_ACTIVE_INVITES,
    loading,
  };
}

export function useFavorsQuery() {
  const { data, loading } = usePollingQuery(queryKeys.favors, fetchFavors);
  return { favors: data ?? EMPTY_FAVORS, loading };
}

export const useCreateInvite = () =>
  useMutation({
    mutationFn: createPartnerInvite,
    onSuccess: invalidate(queryKeys.partnersAll),
  });

export const useRevokeInvite = () =>
  useMutation({
    mutationFn: revokePartnerInvite,
    onSuccess: invalidate(queryKeys.partnersAll),
  });

export const useRemovePartner = () =>
  useMutation({
    mutationFn: removePartner,
    onSuccess: invalidate(queryKeys.workspace),
  });

export const useCreateFavor = () =>
  useMutation({
    mutationFn: createFavor,
    onSuccess: invalidate(queryKeys.favorsAll),
  });

export const useUpdateFavorStatus = () =>
  useMutation({
    mutationFn: ({
      favorId,
      status,
      note,
    }: {
      favorId: string;
      status: UpdatableFavorStatus;
      note?: string;
    }) => updateFavorStatus(favorId, status, note),
    onSuccess: (updated) => {
      queryClient.setQueriesData<Favor[]>(
        { queryKey: queryKeys.favorsAll },
        (prev) => prev?.map((f) => (f.id === updated.id ? updated : f))
      );
    },
  });

export function useWorkspaceSync() {
  const userId = useWorkspaceUserId();
  const enabled = Boolean(userId);
  const [refreshing, setRefreshing] = useState(false);
  const fetchingCount = useIsFetching({ queryKey: queryKeys.workspace });
  const latest = userId
    ? Math.max(
        queryClient.getQueryState(queryKeys.partners(userId))?.dataUpdatedAt ?? 0,
        queryClient.getQueryState(queryKeys.favors(userId))?.dataUpdatedAt ?? 0
      )
    : 0;

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setRefreshing(true);
    try {
      await queryClient.refetchQueries(
        { queryKey: queryKeys.workspace },
        { throwOnError: true }
      );
      clearWorkspaceError();
    } catch (err) {
      if (!isUnauthorized(err)) {
        setWorkspaceError(getErrorMessage(err, 'Failed to sync workspace'));
      }
    } finally {
      setRefreshing(false);
    }
  }, [enabled]);

  return {
    syncing: enabled && (fetchingCount > 0 || refreshing),
    refreshing,
    lastSyncedAt: enabled && latest > 0 ? latest : null,
    refresh,
    syncSilent: syncWorkspaceSilent,
  };
}
