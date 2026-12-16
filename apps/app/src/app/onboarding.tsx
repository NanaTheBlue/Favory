import { Redirect, useRouter } from 'expo-router';
import { AppShell } from '../components/AppShell';
import { DisplayNameOnboarding } from '../components/DisplayNameOnboarding';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';

export default function OnboardingScreen() {
  const { user } = useAuth();
  const { invite } = useWorkspace();
  const router = useRouter();

  if (!user) {
    return <Redirect href="/login" />;
  }
  if (!user.needsDisplayName) {
    return <Redirect href="/" />;
  }

  return (
    <AppShell centered>
      <DisplayNameOnboarding
        mode="onboarding"
        invitePreview={invite.preview}
        onSaved={() => router.replace('/')}
      />
    </AppShell>
  );
}
