import { Redirect, Slot, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppShell } from '../../components/AppShell';
import { DisplayNameOnboarding } from '../../components/DisplayNameOnboarding';
import { InviteAlert } from '../../components/InviteAlert';
import { LiveStatusOverlay } from '../../components/LiveStatusOverlay';
import { ErrorBanner } from '../../components/Panel';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function WorkspaceLayout() {
  const auth = useAuth();
  const workspace = useWorkspace();
  const router = useRouter();
  const [editingDisplayName, setEditingDisplayName] = useState(false);

  if (!auth.user) {
    return <Redirect href="/login" />;
  }
  if (auth.user.needsDisplayName) {
    return <Redirect href="/onboarding" />;
  }

  function openEditDisplayName() {
    auth.clearError();
    setEditingDisplayName(true);
  }

  async function onAcceptInvite() {
    const linkedPartner = await workspace.handleAcceptInvite();
    if (linkedPartner) {
      router.push('/');
    }
  }

  if (editingDisplayName) {
    return (
      <AppShell centered allowDrawer onEditDisplayName={openEditDisplayName}>
        <DisplayNameOnboarding
          mode="edit"
          invitePreview={workspace.invite.preview}
          onSaved={() => {
            setEditingDisplayName(false);
            workspace.reloadFavorsSilent();
          }}
          onCancel={() => setEditingDisplayName(false)}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      allowDrawer
      refreshing={workspace.refreshing}
      onRefresh={() => void workspace.handleRefresh()}
      onEditDisplayName={openEditDisplayName}
      overlay={
        <LiveStatusOverlay
          partners={workspace.partners}
          favors={workspace.favors}
          lastSyncedAt={workspace.lastSyncedAt}
          syncing={workspace.syncing || workspace.refreshing}
          onSyncNow={() => void workspace.runSilentSync()}
          onSelectPartner={(partnerId) => {
            workspace.setFilterPartnerId(partnerId);
            router.push('/');
          }}
        />
      }
    >
      <View style={styles.mainStack}>
        {workspace.invite.inviteCode && (
          <InviteAlert
            preview={workspace.invite.preview}
            loading={workspace.invite.loadingPreview}
            accepting={workspace.invite.accepting}
            error={workspace.invite.inviteError}
            onAccept={() => void onAcceptInvite()}
            onDismiss={workspace.invite.dismissInvite}
          />
        )}

        {workspace.activeError && (
          <ErrorBanner
            message={workspace.activeError}
            onDismiss={workspace.dismissActiveError}
          />
        )}

        <Slot />
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  mainStack: {
    gap: 14,
  },
});
