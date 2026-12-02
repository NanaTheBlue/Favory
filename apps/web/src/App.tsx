import { useRef, useState } from 'react';
import { AuthScreen } from './components/auth/AuthScreen';
import { FavorForm } from './components/favors/FavorForm';
import { FavorList } from './components/favors/FavorList';
import { Header } from './components/layout/Header';
import { type ActiveTab, TabNav } from './components/layout/TabNav';
import { InviteBanner } from './components/partners/InviteBanner';
import { InviteGenerator } from './components/partners/InviteGenerator';
import { PartnerList } from './components/partners/PartnerList';
import { Alert } from './components/ui/Alert';
import { Card } from './components/ui/Card';
import { useAuth } from './hooks/useAuth';
import { useFavors } from './hooks/useFavors';
import { useHealth } from './hooks/useHealth';
import { useInviteLink } from './hooks/useInviteLink';
import { usePartners } from './hooks/usePartners';
import styles from './App.module.css';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('favors');
  const [preferredPartnerId, setPreferredPartnerId] = useState('');
  const inviteSectionRef = useRef<HTMLDivElement>(null);

  const { status: health, checkHealth } = useHealth();
  const auth = useAuth();
  const invite = useInviteLink();
  const partnersState = usePartners(Boolean(auth.user));
  const favorsState = useFavors(Boolean(auth.user));

  async function handleAcceptInvite() {
    const linkedPartner = await invite.acceptCurrentInvite();
    if (linkedPartner) {
      partnersState.mergeAcceptedPartner(linkedPartner);
      setPreferredPartnerId(linkedPartner.id);
      setActiveTab('favors');
    }
  }

  function handleSelectPartnerForFavor(partnerId: string) {
    setPreferredPartnerId(partnerId);
    setActiveTab('favors');
  }

  async function handleRemovePartner(partnerId: string): Promise<boolean> {
    const removed = await partnersState.unpairPartner(partnerId);
    if (removed) {
      if (preferredPartnerId === partnerId) {
        setPreferredPartnerId('');
      }
      if (favorsState.filterPartnerId === partnerId) {
        favorsState.setFilterPartnerId('');
      } else {
        void favorsState.reloadFavors();
      }
    }
    return removed;
  }

  function handleFocusInviteSection() {
    setActiveTab('partners');
    inviteSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  const activeError = auth.error ?? partnersState.error ?? favorsState.error;
  function dismissActiveError() {
    auth.clearError();
    partnersState.clearError();
    favorsState.clearError();
  }

  return (
    <div className={styles.shell}>
      <Header
        user={auth.user}
        health={health}
        onRefreshHealth={() => void checkHealth()}
        onLogout={() => void auth.logout()}
      />

      {auth.initializing ? (
        <div className={styles.loadingBox}>LOADING SAVE DATA...</div>
      ) : !auth.user ? (
        <main className={styles.stack}>
          <AuthScreen
            submitting={auth.submitting}
            error={auth.error}
            invitePreview={invite.preview}
            onClearError={auth.clearError}
            onLogin={auth.login}
            onRegister={auth.register}
          />
        </main>
      ) : (
        <>
          {invite.inviteCode && (
            <InviteBanner
              currentUserId={auth.user.id}
              preview={invite.preview}
              loading={invite.loadingPreview}
              accepting={invite.accepting}
              error={invite.inviteError}
              onAccept={() => void handleAcceptInvite()}
              onDismiss={invite.dismissInvite}
            />
          )}

          {activeError && (
            <Alert message={activeError} onDismiss={dismissActiveError} />
          )}

          <div className={styles.mobileTabs}>
            <TabNav
              activeTab={activeTab}
              partnerCount={partnersState.partners.length}
              onSelectTab={setActiveTab}
            />
          </div>

          <main className={styles.dashboardGrid} data-active-tab={activeTab}>
            <div className={styles.leftPane}>
              <div className={styles.favorsItem}>
                <Card title="NEW FAVOR" icon="heart">
                  <FavorForm
                    partners={partnersState.partners}
                    preferredPartnerId={preferredPartnerId}
                    submitting={favorsState.submitting}
                    onCreateFavor={favorsState.addFavor}
                    onOpenInviteTab={handleFocusInviteSection}
                  />
                </Card>
              </div>

              <div ref={inviteSectionRef} className={styles.partnersItem}>
                <Card title="LOVE-LETTER INVITE" icon="letter">
                  <InviteGenerator
                    invites={partnersState.activeInvites}
                    creating={partnersState.creatingInvite}
                    onCreateInvite={partnersState.generateInvite}
                  />
                </Card>
              </div>

              <div className={styles.partnersItem}>
                <Card
                  title={`PARTNERS (${partnersState.partners.length})`}
                  icon="double-heart"
                >
                  <PartnerList
                    partners={partnersState.partners}
                    loading={partnersState.loading}
                    removingPartnerId={partnersState.removingPartnerId}
                    onSelectPartnerForFavor={handleSelectPartnerForFavor}
                    onRemovePartner={handleRemovePartner}
                  />
                </Card>
              </div>
            </div>

            <div className={`${styles.rightPane} ${styles.favorsItem}`}>
              <Card
                title={`FAVOR LOG (${favorsState.favors.length})`}
                icon="sparkle"
              >
                <FavorList
                  favors={favorsState.favors}
                  partners={partnersState.partners}
                  currentUserId={auth.user.id}
                  filterPartnerId={favorsState.filterPartnerId}
                  loading={favorsState.loading}
                  pendingFavorId={favorsState.pendingFavorId}
                  onSelectFilterPartner={favorsState.setFilterPartnerId}
                  onUpdateStatus={favorsState.changeFavorStatus}
                />
              </Card>
            </div>
          </main>
        </>
      )}
    </div>
  );
}

export default App;
