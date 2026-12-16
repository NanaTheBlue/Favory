import type {
  Favor,
  InvitePreview,
  Partner,
  PartnerInvite,
  UpdatableFavorStatus,
} from '@favory/api';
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
import type { CreateFavorPayload } from '../services/api';
import { useAuth } from './AuthContext';

export interface WorkspaceInviteState {
  inviteCode: string | null;
  preview: InvitePreview | null;
  loadingPreview: boolean;
  accepting: boolean;
  inviteError: string | null;
  inspectInviteInput: (rawInput: string) => boolean;
  dismissInvite: () => void;
}

export interface WorkspaceContextValue {
  workspaceReady: boolean;
  partners: Partner[];
  activeInvites: PartnerInvite[];
  maxActiveInvites: number;
  partnersLoading: boolean;
  creatingInvite: boolean;
  revokingInviteId: string | null;
  removingPartnerId: string | null;
  generateInvite: () => Promise<PartnerInvite | null>;
  revokeInvite: (inviteId: string) => Promise<boolean>;

  favors: Favor[];
  filterPartnerId: string;
  setFilterPartnerId: (partnerId: string) => void;
  favorsLoading: boolean;
  submittingFavor: boolean;
  pendingFavorId: string | null;
  changeFavorStatus: (
    favorId: string,
    status: UpdatableFavorStatus
  ) => Promise<boolean>;
  reloadFavorsSilent: () => void;

  invite: WorkspaceInviteState;
  preferredPartnerId: string;
  setPreferredPartnerId: (partnerId: string) => void;

  refreshing: boolean;
  syncing: boolean;
  lastSyncedAt: number | null;
  activeError: string | null;
  dismissActiveError: () => void;

  runSilentSync: () => Promise<void>;
  handleRefresh: () => Promise<void>;
  handleLogout: () => Promise<void>;
  handleAcceptInvite: () => Promise<Partner | null>;
  handleRemovePartner: (partnerId: string) => Promise<boolean>;
  handleCreateFavor: (payload: CreateFavorPayload) => Promise<boolean>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

interface WorkspaceProviderProps {
  onOpenSection?: (section: 'quests' | 'partners') => void;
  pauseBackgroundSync?: boolean;
  children: ReactNode;
}

export function WorkspaceProvider({
  onOpenSection,
  pauseBackgroundSync = false,
  children,
}: WorkspaceProviderProps) {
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
        pauseBackgroundSync ||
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
    onSyncNeeded: () => {
      void runSilentSync();
    },
    onOpenSection,
  });

  const handleRefresh = useCallback(async () => {
    if (!workspaceReady) return;
    setRefreshing(true);
    setSyncing(true);
    try {
      await Promise.all([
        partnersState.reloadPartners(),
        favorsState.reloadFavors(),
      ]);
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
        setPreferredPartnerId((current) =>
          current === partnerId ? '' : current
        );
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

  const handleCreateFavor = useCallback(
    async (payload: CreateFavorPayload): Promise<boolean> => {
      return favorsState.addFavor(payload);
    },
    [favorsState.addFavor]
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

  const inviteState = useMemo<WorkspaceInviteState>(
    () => ({
      inviteCode: invite.inviteCode,
      preview: invite.preview,
      loadingPreview: invite.loadingPreview,
      accepting: invite.accepting,
      inviteError: invite.inviteError,
      inspectInviteInput: invite.inspectInviteInput,
      dismissInvite: invite.dismissInvite,
    }),
    [
      invite.inviteCode,
      invite.preview,
      invite.loadingPreview,
      invite.accepting,
      invite.inviteError,
      invite.inspectInviteInput,
      invite.dismissInvite,
    ]
  );

  const value = useMemo<WorkspaceContextValue>(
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
      reloadFavorsSilent,

      invite: inviteState,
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
      handleCreateFavor,
    }),
    [
      workspaceReady,
      partnersState.partners,
      partnersState.activeInvites,
      partnersState.maxActiveInvites,
      partnersState.loading,
      partnersState.creatingInvite,
      partnersState.revokingInviteId,
      partnersState.removingPartnerId,
      partnersState.generateInvite,
      partnersState.revokeInvite,
      favorsState.favors,
      favorsState.filterPartnerId,
      favorsState.setFilterPartnerId,
      favorsState.loading,
      favorsState.submitting,
      favorsState.pendingFavorId,
      favorsState.changeFavorStatus,
      reloadFavorsSilent,
      inviteState,
      preferredPartnerId,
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
      handleCreateFavor,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside a WorkspaceProvider');
  }
  return ctx;
}
