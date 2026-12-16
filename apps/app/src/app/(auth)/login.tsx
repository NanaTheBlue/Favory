import { AppShell } from '../../components/AppShell';
import { AuthView } from '../../components/AuthView';

export default function LoginScreen() {
  return (
    <AppShell centered>
      <AuthView />
    </AppShell>
  );
}
