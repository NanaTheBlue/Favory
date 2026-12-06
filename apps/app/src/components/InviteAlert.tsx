import type { InvitePreview } from '@favory/api';
import type { Palette } from '../theme/palette';
import { ActionButton, NoticeBanner } from './Panel';

interface InviteAlertProps {
  currentUserId: string;
  preview: InvitePreview | null;
  loading: boolean;
  accepting: boolean;
  error: string | null;
  palette: Palette;
  onAccept: () => void;
  onDismiss: () => void;
}

export function InviteAlert({
  currentUserId,
  preview,
  loading,
  accepting,
  error,
  palette,
  onAccept,
  onDismiss,
}: InviteAlertProps) {
  if (loading) {
    return (
      <NoticeBanner
        tag="INVITE"
        tone="accent"
        palette={palette}
        message="Checking invite link..."
      />
    );
  }

  if (error) {
    return (
      <NoticeBanner
        tag="INVITE"
        tone="danger"
        palette={palette}
        message={error}
        onDismiss={onDismiss}
      />
    );
  }

  if (!preview) return null;

  const isOwnInvite = preview.inviterId === currentUserId;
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
      palette={palette}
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
              palette={palette}
              onPress={onAccept}
            />
            <ActionButton
              size="sm"
              variant="secondary"
              disabled={accepting}
              label="DISMISS"
              palette={palette}
              onPress={onDismiss}
            />
          </>
        ) : undefined
      }
    />
  );
}
