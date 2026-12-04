import type { Favor, Partner, UpdatableFavorStatus } from '@favory/api';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IS_WEB } from '../services/api';
import { PIXEL_FONT, type Palette } from '../theme/palette';
import { FavorTicket } from './FavorTicket';
import { Panel, PixelButton } from './Panel';

interface QuestBoardProps {
  favors: Favor[];
  partners: Partner[];
  currentUserId: string;
  filterPartnerId: string;
  loading: boolean;
  refreshing: boolean;
  pendingFavorId: string | null;
  isDesktop: boolean;
  isWideGrid: boolean;
  palette: Palette;
  onSelectFilterPartner: (partnerId: string) => void;
  onUpdateStatus: (favorId: string, status: UpdatableFavorStatus) => Promise<boolean>;
  onRefresh: () => void;
}

export function QuestBoard({
  favors,
  partners,
  currentUserId,
  filterPartnerId,
  loading,
  refreshing,
  pendingFavorId,
  isDesktop,
  isWideGrid,
  palette,
  onSelectFilterPartner,
  onUpdateStatus,
  onRefresh,
}: QuestBoardProps) {
  const hudTiles = [
    {
      label: 'WAITING',
      count: favors.filter((f) => f.status === 'pending').length,
      bg: palette.butterSoft,
      top: palette.butter,
      fg: palette.butterDeep,
    },
    {
      label: 'ACTIVE',
      count: favors.filter((f) => f.status === 'accepted').length,
      bg: palette.skySoft,
      top: palette.sky,
      fg: palette.skyDeep,
    },
    {
      label: 'DONE ♥',
      count: favors.filter((f) => f.status === 'completed').length,
      bg: palette.mintSoft,
      top: palette.mint,
      fg: palette.mintDeep,
    },
  ];

  const filterItems = [
    { id: '', label: 'All partners' },
    ...partners.map((p) => ({ id: p.id, label: p.displayName })),
  ];

  return (
    <Panel
      title="QUEST BOARD"
      subtitle="Shared couple favors & requests"
      badge={`${favors.length} ${favors.length === 1 ? 'TICKET' : 'TICKETS'}`}
      variant="board"
      palette={palette}
    >
      <View style={styles.stack}>
        <View style={styles.hudRow}>
          {hudTiles.map((tile) => (
            <View
              key={tile.label}
              style={[
                styles.hudTile,
                {
                  backgroundColor: tile.bg,
                  borderColor: palette.border,
                  borderTopColor: tile.top,
                },
              ]}
            >
              <Text style={[styles.hudNum, { color: tile.fg }]}>{tile.count}</Text>
              <Text style={[styles.hudLabel, { color: palette.textMuted }]}>
                {tile.label}
              </Text>
            </View>
          ))}
        </View>

        {(partners.length > 1 || IS_WEB) && (
          <View style={styles.toolbarRow}>
            <View role="group" aria-label="Filter by partner" style={styles.filterRow}>
              {partners.length > 1 &&
                filterItems.map((item) => {
                  const selected = filterPartnerId === item.id;
                  return (
                    <Pressable
                      key={item.id || 'all'}
                      role="button"
                      aria-pressed={selected}
                      onPress={() => onSelectFilterPartner(item.id)}
                      style={[
                        styles.filterPill,
                        {
                          borderColor: selected ? palette.border : palette.borderSoft,
                          backgroundColor: selected
                            ? palette.lavenderSoft
                            : palette.surfaceInset,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterText,
                          {
                            color: selected ? palette.lavenderDeep : palette.textMuted,
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
            </View>

            {IS_WEB && (
              <PixelButton
                size="sm"
                disabled={refreshing}
                label={refreshing ? 'SYNCING...' : '↻ SYNC'}
                bg={palette.surfaceInset}
                fg={palette.text}
                border={palette.border}
                onPress={onRefresh}
              />
            )}
          </View>
        )}

        {loading ? (
          <Text style={[styles.emptyCopy, { color: palette.textMuted }]}>
            Loading quest board...
          </Text>
        ) : favors.length === 0 ? (
          <View
            style={[
              styles.emptyBoard,
              { backgroundColor: palette.surfaceInset, borderColor: palette.borderSoft },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              NO ACTIVE TICKETS YET
            </Text>
            <Text style={[styles.emptyCopy, { color: palette.textMuted }]}>
              {isDesktop
                ? 'Print your first favor request or sweet offer from the composer on the left!'
                : 'Tap + NEW below to print your first favor request or offer!'}
            </Text>
          </View>
        ) : (
          <View style={[styles.ticketList, isWideGrid && styles.ticketGrid]}>
            {favors.map((favor) => (
              <View key={favor.id} style={isWideGrid ? styles.ticketGridCell : undefined}>
                <FavorTicket
                  favor={favor}
                  currentUserId={currentUserId}
                  busy={pendingFavorId === favor.id}
                  palette={palette}
                  onUpdateStatus={onUpdateStatus}
                />
              </View>
            ))}
          </View>
        )}
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  hudRow: { flexDirection: 'row', gap: 8 },
  hudTile: { flex: 1, borderWidth: 2, borderTopWidth: 5, paddingVertical: 10, paddingHorizontal: 6, alignItems: 'center', gap: 2 },
  hudNum: { fontFamily: PIXEL_FONT, fontSize: 18, fontWeight: '900' },
  hudLabel: { fontFamily: PIXEL_FONT, fontSize: 9, fontWeight: '800' },
  toolbarRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, flex: 1 },
  filterPill: { borderWidth: 2, paddingHorizontal: 10, paddingVertical: 6 },
  filterText: { fontSize: 12, fontWeight: '800' },
  emptyBoard: { borderWidth: 2, borderStyle: 'dashed', padding: 24, alignItems: 'center', gap: 6 },
  emptyTitle: { fontFamily: PIXEL_FONT, fontSize: 12, fontWeight: '800' },
  emptyCopy: { textAlign: 'center', fontSize: 13, fontWeight: '600', lineHeight: 19 },
  ticketList: { gap: 11 },
  ticketGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  ticketGridCell: { width: '48.8%' },
});
