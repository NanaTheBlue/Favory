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
  partners: ['workspace', 'partners'] as const,
  favors: ['workspace', 'favors'] as const,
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
      if (query.state.data === undefined && query.queryKey[0] === 'workspace') {
        setWorkspaceError(getErrorMessage(err, 'Failed to load workspace'));
      }
    },
  }),
  mutationCache: new MutationCache({
    onMutate: (_vars, mutation) => {
      if (!mutation.options.meta?.localError) clearWorkspaceError();
    },
    onError: (err, _vars, _ctx, mutation) => {
      if (!mutation.options.meta?.localError) {
        setWorkspaceError(getErrorMessage(err, 'Request failed'));
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 3_000,
      retry: 1,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

const invalidate = (queryKey: readonly unknown[]) => () =>
  queryClient.invalidateQueries({ queryKey });

export const syncWorkspaceSilent = (): Promise<void> =>
  queryClient.invalidateQueries({ queryKey: queryKeys.workspace });

function useWorkspaceEnabled(): boolean {
  const { user } = useAuth();
  return Boolean(user && !user.needsDisplayName);
}

function usePollingQuery<T>(queryKey: readonly unknown[], queryFn: () => Promise<T>) {
  const enabled = useWorkspaceEnabled();
  const refetchInterval = useIsMutating() > 0 ? false : SYNC_INTERVAL_MS;
  const query = useQuery({ queryKey, queryFn, enabled, refetchInterval });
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
  const { data, loading } = usePollingQuery(queryKeys.favors, () => fetchFavors());
  return { favors: data ?? EMPTY_FAVORS, loading };
}

export const useCreateInvite = () =>
  useMutation({
    mutationFn: createPartnerInvite,
    onSuccess: invalidate(queryKeys.partners),
  });

export const useRevokeInvite = () =>
  useMutation({
    mutationFn: revokePartnerInvite,
    onSuccess: invalidate(queryKeys.partners),
  });

export const useRemovePartner = () =>
  useMutation({
    mutationFn: removePartner,
    onSuccess: invalidate(queryKeys.workspace),
  });

export const useCreateFavor = () =>
  useMutation({
    mutationFn: createFavor,
    onSuccess: invalidate(queryKeys.favors),
  });

export const useUpdateFavorStatus = () =>
  useMutation({
    mutationFn: ({
      favorId,
      status,
    }: {
      favorId: string;
      status: UpdatableFavorStatus;
    }) => updateFavorStatus(favorId, status),
    onSuccess: (updated) => {
      queryClient.setQueryData<Favor[]>(queryKeys.favors, (prev) =>
        prev?.map((f) => (f.id === updated.id ? updated : f))
      );
    },
  });

export function useWorkspaceSync() {
  const enabled = useWorkspaceEnabled();
  const [refreshing, setRefreshing] = useState(false);
  const fetchingCount = useIsFetching({ queryKey: queryKeys.workspace });
  const latest = Math.max(
    queryClient.getQueryState(queryKeys.partners)?.dataUpdatedAt ?? 0,
    queryClient.getQueryState(queryKeys.favors)?.dataUpdatedAt ?? 0
  );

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
      setWorkspaceError(getErrorMessage(err, 'Failed to sync workspace'));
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
