import { Redirect } from 'expo-router';
import { AppShell } from '../components/AppShell';
import { DisplayNameOnboarding } from '../components/DisplayNameOnboarding';
import { useAuth } from '../context/AuthContext';

export default function OnboardingScreen() {
  const { user } = useAuth();

  if (!user) {
    return <Redirect href="/login" />;
  }
  if (!user.needsDisplayName) {
    return <Redirect href="/" />;
  }

  return (
    <AppShell centered>
      <DisplayNameOnboarding />
    </AppShell>
  );
}
