import type { Partner } from '@favory/api';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useFavors } from '../hooks/useFavors';
import { useForegroundSync } from '../hooks/useForegroundSync';
import { useInviteLink } from '../hooks/useInviteLink';
import { usePartners } from '../hooks/usePartners';
import { usePushNotifications } from '../hooks/usePushNotifications';
import { useAuth } from './AuthContext';

function useWorkspaceValue(onOpenSection?: (section: 'quests' | 'partners') => void) {
  const auth = useAuth();
  const invite = useInviteLink();
  const workspaceReady = Boolean(auth.user && !auth.user.needsDisplayName);

  const partnersState = usePartners(workspaceReady);
  const favorsState = useFavors(workspaceReady);

  const [preferredPartnerId, setPreferredPartnerId] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  useEffect(() => {
    if (!workspaceReady) {
      setLastSyncedAt(null);
      setPreferredPartnerId('');
      return;
    }
    if (!favorsState.loading && !partnersState.loading) {
      setLastSyncedAt(Date.now());
    }
  }, [workspaceReady, favorsState.loading, partnersState.loading]);

  const runSilentSync = useCallback(async () => {
    setSyncing(true);
    try {
      await Promise.all([
        partnersState.reloadPartners({ silent: true }),
        favorsState.reloadFavors({ silent: true }),
      ]);
      setLastSyncedAt(Date.now());
    } finally {
      setSyncing(false);
    }
  }, [partnersState.reloadPartners, favorsState.reloadFavors]);

  useForegroundSync(
    workspaceReady,
    async () => {
      if (
        refreshing ||
        favorsState.submitting ||
        Boolean(favorsState.pendingFavorId) ||
        partnersState.creatingInvite ||
        Boolean(partnersState.revokingInviteId) ||
        Boolean(partnersState.removingPartnerId)
      ) {
        return;
      }
      await runSilentSync();
    },
    { intervalMs: 25_000 }
  );

  const push = usePushNotifications({
    enabled: workspaceReady,
    onSyncNeeded: () => void runSilentSync(),
    onOpenSection,
  });

  const handleRefresh = useCallback(async () => {
    if (!workspaceReady) return;
    setRefreshing(true);
    setSyncing(true);
    try {
      await Promise.all([partnersState.reloadPartners(), favorsState.reloadFavors()]);
      setLastSyncedAt(Date.now());
    } finally {
      setRefreshing(false);
      setSyncing(false);
    }
  }, [workspaceReady, partnersState.reloadPartners, favorsState.reloadFavors]);

  const handleLogout = useCallback(async () => {
    await push.unregisterCurrentToken();
    await auth.logout();
  }, [push.unregisterCurrentToken, auth.logout]);

  const handleAcceptInvite = useCallback(async (): Promise<Partner | null> => {
    const linkedPartner = await invite.acceptCurrentInvite();
    if (linkedPartner) {
      partnersState.mergeAcceptedPartner(linkedPartner);
      setPreferredPartnerId(linkedPartner.id);
    }
    return linkedPartner;
  }, [invite.acceptCurrentInvite, partnersState.mergeAcceptedPartner]);

  const handleRemovePartner = useCallback(
    async (partnerId: string): Promise<boolean> => {
      const removed = await partnersState.unpairPartner(partnerId);
      if (removed) {
        setPreferredPartnerId((cur) => (cur === partnerId ? '' : cur));
        if (favorsState.filterPartnerId === partnerId) {
          favorsState.setFilterPartnerId('');
        } else {
          void favorsState.reloadFavors();
        }
      }
      return removed;
    },
    [
      partnersState.unpairPartner,
      favorsState.filterPartnerId,
      favorsState.setFilterPartnerId,
      favorsState.reloadFavors,
    ]
  );

  const reloadFavorsSilent = useCallback(() => {
    void favorsState.reloadFavors({ silent: true });
  }, [favorsState.reloadFavors]);

  const activeError = auth.error ?? partnersState.error ?? favorsState.error;
  const dismissActiveError = useCallback(() => {
    auth.clearError();
    partnersState.clearError();
    favorsState.clearError();
  }, [auth.clearError, partnersState.clearError, favorsState.clearError]);

  return useMemo(
    () => ({
      workspaceReady,
      partners: partnersState.partners,
      activeInvites: partnersState.activeInvites,
      maxActiveInvites: partnersState.maxActiveInvites,
      partnersLoading: partnersState.loading,
      creatingInvite: partnersState.creatingInvite,
      revokingInviteId: partnersState.revokingInviteId,
      removingPartnerId: partnersState.removingPartnerId,
      generateInvite: partnersState.generateInvite,
      revokeInvite: partnersState.revokeInvite,

      favors: favorsState.favors,
      filterPartnerId: favorsState.filterPartnerId,
      setFilterPartnerId: favorsState.setFilterPartnerId,
      favorsLoading: favorsState.loading,
      submittingFavor: favorsState.submitting,
      pendingFavorId: favorsState.pendingFavorId,
      changeFavorStatus: favorsState.changeFavorStatus,
      handleCreateFavor: favorsState.addFavor,
      reloadFavorsSilent,

      invite,
      preferredPartnerId,
      setPreferredPartnerId,

      refreshing,
      syncing,
      lastSyncedAt,
      activeError,
      dismissActiveError,

      runSilentSync,
      handleRefresh,
      handleLogout,
      handleAcceptInvite,
      handleRemovePartner,
    }),
    [
      workspaceReady, partnersState, favorsState, reloadFavorsSilent, invite,
      preferredPartnerId, refreshing, syncing, lastSyncedAt, activeError,
      dismissActiveError, runSilentSync, handleRefresh, handleLogout,
      handleAcceptInvite, handleRemovePartner,
    ]
  );
}

export type WorkspaceContextValue = ReturnType<typeof useWorkspaceValue>;

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  onOpenSection,
  children,
}: {
  onOpenSection?: (section: 'quests' | 'partners') => void;
  children: ReactNode;
}) {
  const value = useWorkspaceValue(onOpenSection);
  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside a WorkspaceProvider');
  return ctx;
}
