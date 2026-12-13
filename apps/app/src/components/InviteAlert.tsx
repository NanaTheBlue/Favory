import type { InvitePreview } from '@favory/api';
import { useAuth } from '../context/AuthContext';
import { ActionButton, NoticeBanner } from './Panel';

interface InviteAlertProps {
  preview: InvitePreview | null;
  loading: boolean;
  accepting: boolean;
  error: string | null;
  onAccept: () => void;
  onDismiss: () => void;
}

export function InviteAlert({
  preview,
  loading,
  accepting,
  error,
  onAccept,
  onDismiss,
}: InviteAlertProps) {
  const { user } = useAuth();
  if (loading) {
    return (
      <NoticeBanner
        tag="INVITE"
        tone="accent"
        message="Checking invite link..."
      />
    );
  }

  if (error) {
    return (
      <NoticeBanner
        tag="INVITE"
        tone="danger"
        message={error}
        onDismiss={onDismiss}
      />
    );
  }

  if (!preview) return null;

  const isOwnInvite = preview.inviterId === user?.id;
  const canAccept = !isOwnInvite && preview.status === 'active';

  const message = isOwnInvite
    ? 'This is your own invite link. Send it to your partner so they can pair up.'
    : preview.status !== 'active'
      ? `This invite from ${preview.inviterDisplayName} is already ${preview.status}.`
      : `${preview.inviterDisplayName} sent you a partner invite.`;

  return (
    <NoticeBanner
      tag="INVITE"
      tone={canAccept ? 'accent' : 'amber'}
      message={message}
      onDismiss={onDismiss}
      actions={
        canAccept ? (
          <>
            <ActionButton
              size="sm"
              variant="primary"
              disabled={accepting}
              label={
                accepting
                  ? 'PAIRING...'
                  : `PAIR WITH ${preview.inviterDisplayName.toUpperCase()}`
              }
              onPress={onAccept}
            />
            <ActionButton
              size="sm"
              variant="secondary"
              disabled={accepting}
              label="DISMISS"
              onPress={onDismiss}
            />
          </>
        ) : undefined
      }
    />
  );
}
