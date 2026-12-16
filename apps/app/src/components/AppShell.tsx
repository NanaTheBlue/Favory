import { type ReactNode, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { API_BASE_URL, IS_WEB, isApiUrlConfigured } from '../services/api';
import { AppSidebar, MobileTopBar } from './HeaderBar';
import { NoticeBanner } from './Panel';

interface AppShellProps {
  centered?: boolean;
  allowDrawer?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  onEditDisplayName?: () => void;
  overlay?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  centered = false,
  allowDrawer = false,
  refreshing = false,
  onRefresh,
  onEditDisplayName,
  overlay,
  children,
}: AppShellProps) {
  const { palette } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isDesktop = width >= 900;
  const [drawerOpen, setDrawerOpen] = useState(false);

  const mainScroll = (
    <KeyboardAvoidingView
      style={[styles.flexOne, { backgroundColor: palette.backdrop }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && styles.scrollContentDesktop,
          !isDesktop &&
            !centered && { paddingBottom: Math.max(24, insets.bottom + 16) },
          centered && styles.scrollContentCentered,
        ]}
        keyboardShouldPersistTaps="handled"
        bounces={!centered}
        overScrollMode={!centered ? 'auto' : 'never'}
        showsVerticalScrollIndicator={!centered}
        refreshControl={
          IS_WEB || centered || !onRefresh ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={palette.accent}
            />
          )
        }
      >
        <View
          role="main"
          style={[
            styles.innerContainer,
            centered && styles.innerContainerCentered,
          ]}
        >
          {!isApiUrlConfigured && !IS_WEB && (
            <NoticeBanner
              tag="DEV"
              tone="amber"
              message={`Set EXPO_PUBLIC_API_URL in apps/app/.env for a physical phone (using ${API_BASE_URL}).`}
            />
          )}
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.flexOne, { backgroundColor: palette.rail }]}
    >
      {isDesktop ? (
        <View style={styles.desktopShell}>
          <AppSidebar onEditDisplayName={onEditDisplayName} />
          <View style={styles.flexOne}>{mainScroll}</View>
        </View>
      ) : (
        <View style={styles.flexOne}>
          <MobileTopBar
            onOpenDrawer={allowDrawer ? () => setDrawerOpen(true) : undefined}
            onEditDisplayName={onEditDisplayName}
          />
          {mainScroll}

          {allowDrawer && (
            <Modal
              visible={drawerOpen}
              transparent
              animationType="fade"
              onRequestClose={() => setDrawerOpen(false)}
            >
              <View style={styles.drawerOverlay}>
                <SafeAreaView
                  edges={['top', 'bottom', 'left']}
                  style={{ backgroundColor: palette.rail, height: '100%' }}
                >
                  <AppSidebar
                    isDrawer
                    onEditDisplayName={onEditDisplayName}
                    onCloseDrawer={() => setDrawerOpen(false)}
                  />
                </SafeAreaView>
                <Pressable
                  aria-label="Close navigation drawer"
                  style={[styles.drawerScrim, { backgroundColor: palette.scrim }]}
                  onPress={() => setDrawerOpen(false)}
                />
              </View>
            </Modal>
          )}
        </View>
      )}
      {isDesktop ? overlay : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  desktopShell: {
    flex: 1,
    flexDirection: 'row',
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 28,
  },
  scrollContentDesktop: {
    paddingHorizontal: 28,
    paddingVertical: 24,
    paddingBottom: 48,
  },
  scrollContentCentered: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingTop: 14,
    paddingBottom: 24,
  },
  innerContainer: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    gap: 14,
  },
  innerContainerCentered: {
    maxWidth: 440,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerScrim: {
    flex: 1,
  },
});
