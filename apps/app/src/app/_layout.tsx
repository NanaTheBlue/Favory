import { QueryClientProvider } from '@tanstack/react-query';
import { Slot, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppShell } from '../components/AppShell';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { WorkspaceProvider } from '../context/WorkspaceContext';
import { queryClient } from '../services/query-client';
import { MONO_FONT } from '../theme/palette';

function RootContent() {
  const { initializing } = useAuth();
  const { palette } = useTheme();
  const router = useRouter();

  return (
    <WorkspaceProvider
      onOpenSection={(section) => {
        router.push(section === 'partners' ? '/partners' : '/');
      }}
    >
      <StatusBar style="light" />
      {initializing ? (
        <AppShell centered>
          <View
            style={[
              styles.loadingCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <ActivityIndicator color={palette.accent} />
            <Text style={[styles.loadingText, { color: palette.textMuted }]}>
              LOADING SESSION...
            </Text>
          </View>
        </AppShell>
      ) : (
        <Slot />
      )}
    </WorkspaceProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <RootContent />
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingCard: {
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 12,
    maxWidth: 340,
    width: '100%',
    alignSelf: 'center',
  },
  loadingText: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
