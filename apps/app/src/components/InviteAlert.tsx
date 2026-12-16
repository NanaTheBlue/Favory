import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { ActionButton, NoticeBanner } from './Panel';

export function InviteAlert() {
  const { user } = useAuth();
  const { invite, handleAcceptInvite } = useWorkspace();
  const router = useRouter();

  if (!invite.inviteCode) return null;

  if (invite.loadingPreview) {
    return (
      <NoticeBanner
        tag="INVITE"
        tone="accent"
        message="Checking invite link..."
      />
    );
  }

  if (invite.inviteError) {
    return (
      <NoticeBanner
        tag="INVITE"
        tone="danger"
        message={invite.inviteError}
        onDismiss={invite.dismissInvite}
      />
    );
  }

  if (!invite.preview) return null;

  const isOwnInvite = invite.preview.inviterId === user?.id;
  const canAccept = !isOwnInvite && invite.preview.status === 'active';

  const message = isOwnInvite
    ? 'This is your own invite link. Send it to your partner so they can pair up.'
    : invite.preview.status !== 'active'
      ? `This invite from ${invite.preview.inviterDisplayName} is already ${invite.preview.status}.`
      : `${invite.preview.inviterDisplayName} sent you a partner invite.`;

  async function onAccept() {
    if (await handleAcceptInvite()) {
      router.push('/');
    }
  }

  return (
    <NoticeBanner
      tag="INVITE"
      tone={canAccept ? 'accent' : 'amber'}
      message={message}
      onDismiss={invite.dismissInvite}
      actions={
        canAccept ? (
          <>
            <ActionButton
              size="sm"
              variant="primary"
              disabled={invite.accepting}
              label={
                invite.accepting
                  ? 'PAIRING...'
                  : `PAIR WITH ${invite.preview.inviterDisplayName.toUpperCase()}`
              }
              onPress={() => void onAccept()}
            />
            <ActionButton
              size="sm"
              variant="secondary"
              disabled={invite.accepting}
              label="DISMISS"
              onPress={invite.dismissInvite}
            />
          </>
        ) : undefined
      }
    />
  );
}
