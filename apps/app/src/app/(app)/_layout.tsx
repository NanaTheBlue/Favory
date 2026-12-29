import { Redirect, Slot } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppShell } from '../../components/AppShell';
import { InviteAlert } from '../../components/InviteAlert';
import { LiveStatusOverlay } from '../../components/LiveStatusOverlay';
import { ErrorBanner } from '../../components/Panel';
import { useAuth } from '../../context/AuthContext';
import {
  clearWorkspaceError,
  useWorkspaceError,
  useWorkspaceSync,
} from '../../services/queries';

function WorkspaceErrorBanner() {
  const { error: authError, clearError } = useAuth();
  const queryError = useWorkspaceError();
  const message = authError ?? queryError;
  if (!message) return null;
  return (
    <ErrorBanner
      message={message}
      onDismiss={() => {
        clearError();
        clearWorkspaceError();
      }}
    />
  );
}

export default function WorkspaceLayout() {
  const { user } = useAuth();
  const { refreshing, refresh } = useWorkspaceSync();

  if (!user) {
    return <Redirect href="/login" />;
  }
  if (user.needsDisplayName) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <AppShell
      allowDrawer
      refreshing={refreshing}
      onRefresh={() => void refresh()}
      overlay={<LiveStatusOverlay />}
    >
      <View style={styles.mainStack}>
        <InviteAlert />
        <WorkspaceErrorBanner />
        <Slot />
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  mainStack: { gap: 14 },
});
