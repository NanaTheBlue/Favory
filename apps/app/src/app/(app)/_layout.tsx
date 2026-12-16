import { Redirect, Slot } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppShell } from '../../components/AppShell';
import { InviteAlert } from '../../components/InviteAlert';
import { LiveStatusOverlay } from '../../components/LiveStatusOverlay';
import { ErrorBanner } from '../../components/Panel';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function WorkspaceLayout() {
  const { user } = useAuth();
  const workspace = useWorkspace();

  if (!user) {
    return <Redirect href="/login" />;
  }
  if (user.needsDisplayName) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <AppShell
      allowDrawer
      refreshing={workspace.refreshing}
      onRefresh={() => void workspace.handleRefresh()}
      overlay={<LiveStatusOverlay />}
    >
      <View style={styles.mainStack}>
        <InviteAlert />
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
