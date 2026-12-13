import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { AuthView } from './components/AuthView';
import { DisplayNameOnboarding } from './components/DisplayNameOnboarding';
import { FavorComposer } from './components/FavorComposer';
import { type AppSection, AppSidebar, MobileTopBar } from './components/HeaderBar';
import { InviteAlert } from './components/InviteAlert';
import { LiveStatusOverlay } from './components/LiveStatusOverlay';
import { ErrorBanner, NoticeBanner } from './components/Panel';
import { PartnersView } from './components/PartnersView';
import { QuestBoard } from './components/QuestBoard';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { useAuth } from './hooks/useAuth';
import { useFavors } from './hooks/useFavors';
import { useForegroundSync } from './hooks/useForegroundSync';
import { useInviteLink } from './hooks/useInviteLink';
import { usePartners } from './hooks/usePartners';
import { usePushNotifications } from './hooks/usePushNotifications';
import { API_BASE_URL, IS_WEB, isApiUrlConfigured } from './services/api';
import { MONO_FONT } from './theme/palette';

function PartnerQuestApp() {
  const { palette, accentKey, setAccentKey } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isDesktop = width >= 900;
  const isWideGrid = width >= 1080;

  const [activeSection, setActiveSection] = useState<AppSection>('quests');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [preferredPartnerId, setPreferredPartnerId] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [editingDisplayName, setEditingDisplayName] = useState(false);

  const auth = useAuth();
  const invite = useInviteLink();
  const needsOnboarding = Boolean(auth.user?.needsDisplayName);
  const showProfileStep = Boolean(auth.user && (needsOnboarding || editingDisplayName));
  const workspaceReady = Boolean(auth.user && !needsOnboarding);

  const partnersState = usePartners(workspaceReady);
  const favorsState = useFavors(workspaceReady);

  useEffect(() => {
    if (!workspaceReady) {
      setLastSyncedAt(null);
      return;
    }
    if (!favorsState.loading && !partnersState.loading) {
      setLastSyncedAt(Date.now());
    }
  }, [workspaceReady, favorsState.loading, partnersState.loading]);

  async function runSilentSync() {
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
  }

  useForegroundSync(
    workspaceReady,
    async () => {
      if (
        refreshing ||
        editingDisplayName ||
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
    onOpenSection: (section) => {
      setActiveSection(section);
    },
  });

  async function handleLogout() {
    setDrawerOpen(false);
    setEditingDisplayName(false);
    await push.unregisterCurrentToken();
    await auth.logout();
  }

  async function handleSaveDisplayName(nextName: string): Promise<boolean> {
    const wasEditing = editingDisplayName && !needsOnboarding;
    const ok = await auth.updateDisplayName(nextName);
    if (ok) {
      setEditingDisplayName(false);
      if (wasEditing) {
        void favorsState.reloadFavors({ silent: true });
      }
    }
    return ok;
  }

  async function handleRefresh() {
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
  }

  async function handleAcceptInvite() {
    const linkedPartner = await invite.acceptCurrentInvite();
    if (linkedPartner) {
      partnersState.mergeAcceptedPartner(linkedPartner);
      setPreferredPartnerId(linkedPartner.id);
      setActiveSection('quests');
    }
  }

  function handleSelectPartnerForFavor(partnerId: string) {
    setPreferredPartnerId(partnerId);
    setActiveSection('new');
  }

  async function handleRemovePartner(partnerId: string): Promise<boolean> {
    const removed = await partnersState.unpairPartner(partnerId);
    if (removed) {
      if (preferredPartnerId === partnerId) setPreferredPartnerId('');
      if (favorsState.filterPartnerId === partnerId) {
        favorsState.setFilterPartnerId('');
      } else {
        void favorsState.reloadFavors();
      }
    }
    return removed;
  }

  async function handleCreateFavor(
    payload: Parameters<typeof favorsState.addFavor>[0]
  ): Promise<boolean> {
    const ok = await favorsState.addFavor(payload);
    if (ok) setActiveSection('quests');
    return ok;
  }

  function openEditDisplayName() {
    auth.clearError();
    setEditingDisplayName(true);
  }

  const activeError = auth.error ?? partnersState.error ?? favorsState.error;
  function dismissActiveError() {
    auth.clearError();
    partnersState.clearError();
    favorsState.clearError();
  }

  const centeredStep =
    (!auth.user && !auth.initializing) || showProfileStep;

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
            workspaceReady &&
            !showProfileStep && { paddingBottom: Math.max(24, insets.bottom + 16) },
          centeredStep && styles.scrollContentCentered,
        ]}
        keyboardShouldPersistTaps="handled"
        bounces={workspaceReady && !showProfileStep}
        overScrollMode={workspaceReady && !showProfileStep ? 'auto' : 'never'}
        showsVerticalScrollIndicator={workspaceReady && !showProfileStep}
        refreshControl={
          IS_WEB || !workspaceReady || showProfileStep ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void handleRefresh()}
              tintColor={palette.accent}
            />
          )
        }
      >
        <View
          role="main"
          style={[
            styles.innerContainer,
            centeredStep && styles.innerContainerCentered,
          ]}
        >
          {!isApiUrlConfigured && !IS_WEB && (
            <NoticeBanner
              tag="DEV"
              tone="amber"
              palette={palette}
              message={`Set EXPO_PUBLIC_API_URL in apps/app/.env for a physical phone (using ${API_BASE_URL}).`}
            />
          )}

          {auth.initializing ? (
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
          ) : !auth.user ? (
            <AuthView
              submitting={auth.submitting}
              error={auth.error}
              invitePreview={invite.preview}
              palette={palette}
              onClearError={auth.clearError}
              onLogin={auth.login}
              onRegister={auth.register}
            />
          ) : showProfileStep ? (
            <DisplayNameOnboarding
              key={needsOnboarding ? 'onboarding' : 'edit'}
              mode={needsOnboarding ? 'onboarding' : 'edit'}
              initialName={auth.user.displayName}
              suggestedName={auth.user.displayName}
              invitePreview={invite.preview}
              submitting={auth.submitting}
              error={auth.error}
              palette={palette}
              onClearError={auth.clearError}
              onSave={handleSaveDisplayName}
              onCancel={
                needsOnboarding
                  ? undefined
                  : () => {
                      auth.clearError();
                      setEditingDisplayName(false);
                    }
              }
            />
          ) : (
            <View style={styles.mainStack}>
              {invite.inviteCode && (
                <InviteAlert
                  currentUserId={auth.user.id}
                  preview={invite.preview}
                  loading={invite.loadingPreview}
                  accepting={invite.accepting}
                  error={invite.inviteError}
                  palette={palette}
                  onAccept={() => void handleAcceptInvite()}
                  onDismiss={invite.dismissInvite}
                />
              )}

              {activeError && (
                <ErrorBanner
                  message={activeError}
                  palette={palette}
                  onDismiss={dismissActiveError}
                />
              )}

              {activeSection === 'quests' && (
                <QuestBoard
                  favors={favorsState.favors}
                  partners={partnersState.partners}
                  currentUserId={auth.user.id}
                  filterPartnerId={favorsState.filterPartnerId}
                  loading={favorsState.loading}
                  refreshing={refreshing}
                  pendingFavorId={favorsState.pendingFavorId}
                  isDesktop={isDesktop}
                  isWideGrid={isWideGrid}
                  palette={palette}
                  onSelectFilterPartner={favorsState.setFilterPartnerId}
                  onUpdateStatus={favorsState.changeFavorStatus}
                  onRefresh={() => void handleRefresh()}
                  onOpenNewQuest={() => setActiveSection('new')}
                  onOpenPartners={() => setActiveSection('partners')}
                />
              )}

              {activeSection === 'new' && (
                <FavorComposer
                  partners={partnersState.partners}
                  preferredPartnerId={preferredPartnerId}
                  submitting={favorsState.submitting}
                  palette={palette}
                  onCreateFavor={handleCreateFavor}
                  onOpenPartnersTab={() => setActiveSection('partners')}
                />
              )}

              {activeSection === 'partners' && (
                <PartnersView
                  partners={partnersState.partners}
                  activeInvites={partnersState.activeInvites}
                  maxActiveInvites={partnersState.maxActiveInvites}
                  loading={partnersState.loading}
                  creatingInvite={partnersState.creatingInvite}
                  revokingInviteId={partnersState.revokingInviteId}
                  removingPartnerId={partnersState.removingPartnerId}
                  palette={palette}
                  onCreateInvite={partnersState.generateInvite}
                  onRevokeInvite={partnersState.revokeInvite}
                  onSelectPartnerForFavor={handleSelectPartnerForFavor}
                  onRemovePartner={handleRemovePartner}
                  onSubmitInviteCode={invite.inspectInviteInput}
                />
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.flexOne, { backgroundColor: palette.rail }]}
    >
      <StatusBar style="light" />

      {isDesktop ? (
        <View style={styles.desktopShell}>
          <AppSidebar
            user={auth.user}
            activeSection={activeSection}
            questCount={favorsState.favors.length}
            partnerCount={partnersState.partners.length}
            accentKey={accentKey}
            palette={palette}
            onSelectSection={(next) => {
              setEditingDisplayName(false);
              setActiveSection(next);
            }}
            onSelectAccent={setAccentKey}
            onEditDisplayName={workspaceReady ? openEditDisplayName : undefined}
            onLogout={() => void handleLogout()}
          />
          <View style={styles.flexOne}>{mainScroll}</View>
        </View>
      ) : (
        <View style={styles.flexOne}>
          <MobileTopBar
            user={auth.user}
            palette={palette}
            onOpenDrawer={workspaceReady ? () => setDrawerOpen(true) : undefined}
            onGoHome={
              workspaceReady
                ? () => {
                    setEditingDisplayName(false);
                    setActiveSection('quests');
                  }
                : undefined
            }
            onEditDisplayName={workspaceReady ? openEditDisplayName : undefined}
            onLogout={() => void handleLogout()}
          />
          {mainScroll}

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
                  user={auth.user}
                  activeSection={activeSection}
                  questCount={favorsState.favors.length}
                  partnerCount={partnersState.partners.length}
                  accentKey={accentKey}
                  palette={palette}
                  onSelectSection={(next) => {
                    setEditingDisplayName(false);
                    setActiveSection(next);
                  }}
                  onSelectAccent={setAccentKey}
                  onEditDisplayName={workspaceReady ? openEditDisplayName : undefined}
                  onLogout={() => void handleLogout()}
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
        </View>
      )}
      {workspaceReady && !showProfileStep && isDesktop && (
        <LiveStatusOverlay
          partners={partnersState.partners}
          favors={favorsState.favors}
          lastSyncedAt={lastSyncedAt}
          syncing={syncing || refreshing}
          palette={palette}
          onSyncNow={() => void runSilentSync()}
          onSelectPartner={(partnerId) => {
            favorsState.setFilterPartnerId(partnerId);
            setActiveSection('quests');
          }}
        />
      )}
    </SafeAreaView>
  );
}

export function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <PartnerQuestApp />
      </ThemeProvider>
    </SafeAreaProvider>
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
  mainStack: {
    gap: 14,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerScrim: {
    flex: 1,
  },
});
