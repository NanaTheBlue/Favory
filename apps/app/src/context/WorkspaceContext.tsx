import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from 'react';
import { useInviteLink } from '../hooks/useInviteLink';
import { usePushNotifications } from '../hooks/usePushNotifications';
import {
  clearWorkspaceError,
  queryClient,
  queryKeys,
  syncWorkspaceSilent,
} from '../services/queries';
import { useAuth } from './AuthContext';

function useWorkspaceSession(onOpenSection?: (section: 'quests' | 'partners') => void) {
  const auth = useAuth();
  const invite = useInviteLink();
  const workspaceReady = Boolean(auth.user && !auth.user.needsDisplayName);

  useEffect(() => {
    if (workspaceReady) return;
    clearWorkspaceError();
    queryClient.removeQueries({ queryKey: queryKeys.workspace });
    void queryClient
      .cancelQueries({ queryKey: queryKeys.workspace })
      .then(() => queryClient.removeQueries({ queryKey: queryKeys.workspace }));
  }, [workspaceReady]);

  const push = usePushNotifications({
    enabled: workspaceReady,
    onSyncNeeded: () => void syncWorkspaceSilent(),
    onOpenSection,
  });

  const handleLogout = useCallback(async () => {
    await push.unregisterCurrentToken();
    await auth.logout();
  }, [push.unregisterCurrentToken, auth.logout]);

  return useMemo(
    () => ({ workspaceReady, invite, handleLogout }),
    [workspaceReady, invite, handleLogout]
  );
}

export type WorkspaceContextValue = ReturnType<typeof useWorkspaceSession>;

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  onOpenSection,
  children,
}: {
  onOpenSection?: (section: 'quests' | 'partners') => void;
  children: ReactNode;
}) {
  const value = useWorkspaceSession(onOpenSection);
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
