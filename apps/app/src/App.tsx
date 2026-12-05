import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthView } from './components/AuthView';
import { DisplayNameOnboarding } from './components/DisplayNameOnboarding';
import { FavorComposer } from './components/FavorComposer';
import { HeaderBar } from './components/HeaderBar';
import { InviteAlert } from './components/InviteAlert';
import { ErrorBanner, PixelButton } from './components/Panel';
import { PartnersView } from './components/PartnersView';
import { QuestBoard } from './components/QuestBoard';
import { useAuth } from './hooks/useAuth';
import { useFavors } from './hooks/useFavors';
import { useForegroundSync } from './hooks/useForegroundSync';
import { useInviteLink } from './hooks/useInviteLink';
import { usePartners } from './hooks/usePartners';
import { usePushNotifications } from './hooks/usePushNotifications';
import { API_BASE_URL, IS_WEB, isApiUrlConfigured } from './services/api';
import { PIXEL_FONT, usePalette } from './theme/palette';

type MobileTab = 'quests' | 'new' | 'partners';

function FavoryUniversalApp() {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const isWideGrid = width >= 1180;

  const [activeTab, setActiveTab] = useState<MobileTab>('quests');
  const [preferredPartnerId, setPreferredPartnerId] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [editingDisplayName, setEditingDisplayName] = useState(false);

  const auth = useAuth();
  const invite = useInviteLink();
  const needsOnboarding = Boolean(auth.user?.needsDisplayName);
  const showProfileStep = Boolean(auth.user && (needsOnboarding || editingDisplayName));
  const workspaceReady = Boolean(auth.user && !needsOnboarding);

  const partnersState = usePartners(workspaceReady);
  const favorsState = useFavors(workspaceReady);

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
      await Promise.all([
        partnersState.reloadPartners({ silent: true }),
        favorsState.reloadFavors({ silent: true }),
      ]);
    },
    { intervalMs: 25_000 }
  );

  const push = usePushNotifications({
    enabled: workspaceReady,
    onSyncNeeded: () => {
      void Promise.all([
        partnersState.reloadPartners({ silent: true }),
        favorsState.reloadFavors({ silent: true }),
      ]);
    },
    onOpenSection: (section) => {
      if (!isDesktop) setActiveTab(section);
    },
  });

  async function handleLogout() {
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
    if (!auth.user) return;
    setRefreshing(true);
    try {
      await Promise.all([
        partnersState.reloadPartners(),
        favorsState.reloadFavors(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleAcceptInvite() {
    const linkedPartner = await invite.acceptCurrentInvite();
    if (linkedPartner) {
      partnersState.mergeAcceptedPartner(linkedPartner);
      setPreferredPartnerId(linkedPartner.id);
      setActiveTab('quests');
    }
  }

  function handleSelectPartnerForFavor(partnerId: string) {
    setPreferredPartnerId(partnerId);
    if (!isDesktop) setActiveTab('new');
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
    if (ok && !isDesktop) setActiveTab('quests');
    return ok;
  }

  const activeError = auth.error ?? partnersState.error ?? favorsState.error;
  function dismissActiveError() {
    auth.clearError();
    partnersState.clearError();
    favorsState.clearError();
  }

  const composerEl = (
    <FavorComposer
      partners={partnersState.partners}
      preferredPartnerId={preferredPartnerId}
      submitting={favorsState.submitting}
      palette={palette}
      onCreateFavor={handleCreateFavor}
      onOpenPartnersTab={() => setActiveTab('partners')}
    />
  );

  const partnersEl = (
    <PartnersView
      partners={partnersState.partners}
      activeInvites={partnersState.activeInvites}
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
  );

  const boardEl = auth.user ? (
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
    />
  ) : null;

  const mobileTabs: Array<{ key: MobileTab; label: string; activeBg: string }> = [
    { key: 'quests', label: '★ QUESTS', activeBg: palette.butter },
    { key: 'new', label: '+ NEW', activeBg: palette.rose },
    {
      key: 'partners',
      label: `♥ PARTNERS (${partnersState.partners.length})`,
      activeBg: palette.lavender,
    },
  ];

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.flexOne, { backgroundColor: palette.bezelBg }]}
    >
      <StatusBar style="light" />
      <HeaderBar
        user={auth.user}
        palette={palette}
        onEditDisplayName={
          workspaceReady
            ? () => {
                auth.clearError();
                setEditingDisplayName(true);
              }
            : undefined
        }
        onLogout={() => void handleLogout()}
      />

      <KeyboardAvoidingView
        style={[styles.flexOne, { backgroundColor: palette.bg }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            isDesktop && styles.scrollContentDesktop,
            ((!auth.user && !auth.initializing && !isDesktop) || showProfileStep) &&
              styles.scrollContentAuthMobile,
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
                tintColor={palette.rose}
              />
            )
          }
        >
          <View role="main" style={styles.innerContainer}>
            {!isApiUrlConfigured && !IS_WEB && (
              <View
                style={[
                  styles.configNotice,
                  { backgroundColor: palette.butterSoft, borderColor: palette.butterDeep },
                ]}
              >
                <Text style={[styles.configNoticeText, { color: palette.butterDeep }]}>
                  Set EXPO_PUBLIC_API_URL in apps/app/.env to connect a physical
                  phone (currently using {API_BASE_URL}).
                </Text>
              </View>
            )}

            {auth.initializing ? (
              <View
                style={[
                  styles.loadingCard,
                  { backgroundColor: palette.bezelBg, borderColor: palette.border },
                ]}
              >
                <ActivityIndicator color={palette.butter} />
                <Text style={[styles.loadingText, { color: palette.bezelText }]}>
                  LOADING SAVE DATA...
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

                {isDesktop ? (
                  <View style={styles.desktopSplit}>
                    <View style={styles.desktopLeftPane}>
                      {composerEl}
                      {partnersEl}
                    </View>
                    <View style={styles.desktopRightPane}>{boardEl}</View>
                  </View>
                ) : (
                  <>
                    {activeTab === 'quests' && boardEl}
                    {activeTab === 'new' && composerEl}
                    {activeTab === 'partners' && partnersEl}
                  </>
                )}
              </View>
            )}
          </View>
        </ScrollView>

        {workspaceReady && !showProfileStep && !isDesktop && (
          <SafeAreaView
            edges={['bottom']}
            style={{ backgroundColor: palette.bezelBg, borderTopWidth: 2, borderTopColor: palette.border }}
          >
            <View role="tablist" aria-label="Main navigation" style={styles.tabBar}>
              {mobileTabs.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <PixelButton
                    key={tab.key}
                    role="tab"
                    selected={active}
                    size="sm"
                    label={tab.label}
                    bg={active ? tab.activeBg : palette.bezelChip}
                    fg={active ? palette.accentContrast : palette.bezelText}
                    border={palette.border}
                    style={styles.tabBtn}
                    onPress={() => setActiveTab(tab.key)}
                  />
                );
              })}
            </View>
          </SafeAreaView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function App() {
  return (
    <SafeAreaProvider>
      <FavoryUniversalApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  scrollContent: { padding: 14, paddingBottom: 32 },
  scrollContentAuthMobile: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingTop: 12,
    paddingBottom: 24,
  },
  scrollContentDesktop: { paddingHorizontal: 24, paddingVertical: 20, paddingBottom: 48 },
  innerContainer: { width: '100%', maxWidth: 1240, alignSelf: 'center', gap: 14 },
  desktopSplit: { flexDirection: 'row', alignItems: 'flex-start', gap: 22 },
  desktopLeftPane: { width: 390, flexShrink: 0, gap: 16 },
  desktopRightPane: { flex: 1, minWidth: 0 },
  configNotice: { borderWidth: 2, padding: 10 },
  configNoticeText: { fontSize: 12, fontWeight: '700', lineHeight: 17 },
  loadingCard: { borderWidth: 2, padding: 28, alignItems: 'center', gap: 12 },
  loadingText: { fontFamily: PIXEL_FONT, fontSize: 12, fontWeight: '800' },
  mainStack: { gap: 14 },
  tabBar: { flexDirection: 'row', gap: 8, paddingHorizontal: 10, paddingVertical: 9 },
  tabBtn: { flex: 1, minHeight: 42 },
});
