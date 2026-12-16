import { AppShell } from '../../components/AppShell';
import { AuthView } from '../../components/AuthView';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function LoginScreen() {
  const { invite } = useWorkspace();

  return (
    <AppShell centered>
      <AuthView invitePreview={invite.preview} />
    </AppShell>
  );
}
