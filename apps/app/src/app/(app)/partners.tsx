import { useRouter } from 'expo-router';
import { PartnersView } from '../../components/PartnersView';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function PartnersScreen() {
  const workspace = useWorkspace();
  const router = useRouter();

  return (
    <PartnersView
      partners={workspace.partners}
      activeInvites={workspace.activeInvites}
      maxActiveInvites={workspace.maxActiveInvites}
      loading={workspace.partnersLoading}
      creatingInvite={workspace.creatingInvite}
      revokingInviteId={workspace.revokingInviteId}
      removingPartnerId={workspace.removingPartnerId}
      onCreateInvite={workspace.generateInvite}
      onRevokeInvite={workspace.revokeInvite}
      onSelectPartnerForFavor={(partnerId) => {
        workspace.setPreferredPartnerId(partnerId);
        router.push('/new');
      }}
      onRemovePartner={workspace.handleRemovePartner}
      onSubmitInviteCode={workspace.invite.inspectInviteInput}
    />
  );
}
