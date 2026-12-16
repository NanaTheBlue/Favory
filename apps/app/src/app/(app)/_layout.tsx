import { Redirect, Slot, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppShell } from '../../components/AppShell';
import { InviteAlert } from '../../components/InviteAlert';
import { LiveStatusOverlay } from '../../components/LiveStatusOverlay';
import { ErrorBanner } from '../../components/Panel';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function WorkspaceLayout() {
  const auth = useAuth();
  const workspace = useWorkspace();
  const router = useRouter();

  if (!auth.user) {
    return <Redirect href="/login" />;
  }
  if (auth.user.needsDisplayName) {
    return <Redirect href="/onboarding" />;
  }

  async function onAcceptInvite() {
    const linkedPartner = await workspace.handleAcceptInvite();
    if (linkedPartner) {
      router.push('/');
    }
  }

  return (
    <AppShell
      allowDrawer
      refreshing={workspace.refreshing}
      onRefresh={() => void workspace.handleRefresh()}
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
