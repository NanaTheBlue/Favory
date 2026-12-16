import { useRouter } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { QuestBoard } from '../../components/QuestBoard';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function QuestsScreen() {
  const workspace = useWorkspace();
  const router = useRouter();
  const { width } = useWindowDimensions();

  return (
    <QuestBoard
      favors={workspace.favors}
      partners={workspace.partners}
      filterPartnerId={workspace.filterPartnerId}
      loading={workspace.favorsLoading}
      refreshing={workspace.refreshing}
      pendingFavorId={workspace.pendingFavorId}
      isDesktop={width >= 900}
      isWideGrid={width >= 1080}
      onSelectFilterPartner={workspace.setFilterPartnerId}
      onUpdateStatus={workspace.changeFavorStatus}
      onRefresh={() => void workspace.handleRefresh()}
      onOpenNewQuest={() => router.push('/new')}
      onOpenPartners={() => router.push('/partners')}
    />
  );
}
