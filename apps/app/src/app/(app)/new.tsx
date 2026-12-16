import { useRouter } from 'expo-router';
import { FavorComposer } from '../../components/FavorComposer';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function NewQuestScreen() {
  const workspace = useWorkspace();
  const router = useRouter();

  return (
    <FavorComposer
      partners={workspace.partners}
      preferredPartnerId={workspace.preferredPartnerId}
      submitting={workspace.submittingFavor}
      onCreateFavor={async (payload) => {
        const ok = await workspace.handleCreateFavor(payload);
        if (ok) router.push('/');
        return ok;
      }}
      onOpenPartnersTab={() => router.push('/partners')}
    />
  );
}
