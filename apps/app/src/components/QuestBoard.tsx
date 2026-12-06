import type { Favor, Partner, UpdatableFavorStatus } from '@favory/api';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IS_WEB } from '../services/api';
import { MONO_FONT, type Palette } from '../theme/palette';
import { FavorTicket } from './FavorTicket';
import { ActionButton, Panel } from './Panel';
import { RecentActivity } from './RecentActivity';

type StatusFilter = 'all' | 'pending' | 'accepted' | 'done';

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
  onOpenNewQuest: () => void;
  onOpenPartners: () => void;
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
  onOpenNewQuest,
  onOpenPartners,
}: QuestBoardProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const waitingCount = favors.filter((f) => f.status === 'pending').length;
  const activeCount = favors.filter((f) => f.status === 'accepted').length;
  const doneCount = favors.filter((f) => f.status === 'completed').length;

  const visibleFavors = favors.filter((f) => {
    if (statusFilter === 'pending') return f.status === 'pending';
    if (statusFilter === 'accepted') return f.status === 'accepted';
    if (statusFilter === 'done') {
      return (
        f.status === 'completed' ||
        f.status === 'declined' ||
        f.status === 'cancelled'
      );
    }
    return true;
  });

  const statusTabs: Array<{ key: StatusFilter; label: string; count: number }> = [
    { key: 'all', label: 'ALL', count: favors.length },
    { key: 'pending', label: 'WAITING', count: waitingCount },
    { key: 'accepted', label: 'ACTIVE', count: activeCount },
    { key: 'done', label: 'ARCHIVE', count: favors.length - waitingCount - activeCount },
  ];

  return (
    <View style={styles.pageStack}>
      <View style={[styles.topSection, isDesktop && styles.topSectionDesktop]}>
        <View
          style={[
            styles.heroPanel,
            isDesktop && styles.heroPanelDesktop,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.heroLeft}>
            <View style={styles.liveRow}>
              <View
                style={[
                  styles.liveDot,
                  {
                    backgroundColor:
                      partners.length > 0 ? palette.green : palette.amber,
                  },
                ]}
              />
              <Text style={[styles.liveText, { color: palette.textMuted }]}>
                {partners.length > 0
                  ? `LIVE · ${partners.length} LINKED ${partners.length === 1 ? 'PARTNER' : 'PARTNERS'}`
                  : 'READY · NO PARTNER LINKED YET'}
              </Text>
            </View>

            <Text style={[styles.heroHeadline, { color: palette.text }]}>
              QUEST BOARD
            </Text>

            <View style={styles.heroActions}>
              <ActionButton
                size="sm"
                variant="primary"
                label="+ NEW QUEST"
                palette={palette}
                onPress={onOpenNewQuest}
              />
              <ActionButton
                size="sm"
                variant="secondary"
                label={`PARTNERS (${partners.length})`}
                palette={palette}
                onPress={onOpenPartners}
              />
              {IS_WEB && (
                <ActionButton
                  size="sm"
                  variant="secondary"
                  disabled={refreshing}
                  label={refreshing ? 'SYNCING...' : '↻ SYNC'}
                  palette={palette}
                  onPress={onRefresh}
                />
              )}
            </View>
          </View>

          <View
            style={[
              styles.statsRow,
              { borderTopColor: palette.borderSubtle },
            ]}
          >
            <View style={styles.statBlock}>
              <Text style={[styles.statNum, { color: palette.amber }]}>
                {waitingCount}
              </Text>
              <Text style={[styles.statLabel, { color: palette.textMuted }]}>
                WAITING
              </Text>
            </View>
            <View style={styles.statBlock}>
              <Text style={[styles.statNum, { color: palette.green }]}>
                {activeCount}
              </Text>
              <Text style={[styles.statLabel, { color: palette.textMuted }]}>
                ACTIVE
              </Text>
            </View>
            <View style={styles.statBlock}>
              <Text style={[styles.statNum, { color: palette.textSecondary }]}>
                {doneCount}
              </Text>
              <Text style={[styles.statLabel, { color: palette.textMuted }]}>
                DONE
              </Text>
            </View>
          </View>
        </View>

        {isDesktop && (
          <View
            style={[
              styles.activityDesktopWrap,
              isWideGrid && styles.activityDesktopWide,
            ]}
          >
            <RecentActivity
              favors={favors}
              palette={palette}
              style={styles.activityCardDesktop}
            />
          </View>
        )}
      </View>

      {partners.length === 0 && !loading && (
        <Panel
          title="PAIR UP FIRST"
          tone="amber"
          dotColor={palette.amber}
          palette={palette}
        >
          <View style={styles.calloutRow}>
            <Text style={[styles.calloutText, { color: palette.textSecondary }]}>
              Generate a single-use invite link in Partners (or paste a code from
              your partner) to start trading quests together.
            </Text>
            <ActionButton
              size="sm"
              variant="primary"
              label="OPEN PARTNERS →"
              palette={palette}
              onPress={onOpenPartners}
            />
          </View>
        </Panel>
      )}

      <Panel
        title="QUESTS"
        meta={`${visibleFavors.length} ${visibleFavors.length === 1 ? 'LISTING' : 'LISTINGS'}`}
        palette={palette}
      >
        <View style={styles.boardBody}>
          <View style={styles.filterBar}>
            <View role="group" aria-label="Filter by status" style={styles.filterRow}>
              {statusTabs.map((tab) => {
                const selected = statusFilter === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    role="button"
                    aria-pressed={selected}
                    onPress={() => setStatusFilter(tab.key)}
                    style={[
                      styles.filterChip,
                      {
                        borderColor: selected ? palette.greenBorder : palette.border,
                        backgroundColor: selected
                          ? palette.greenSoft
                          : palette.surfaceInset,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterLabel,
                        { color: selected ? palette.green : palette.textMuted },
                      ]}
                    >
                      {tab.label}
                    </Text>
                    <Text
                      style={[
                        styles.filterCount,
                        { color: selected ? palette.green : palette.textDim },
                      ]}
                    >
                      {tab.count}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {partners.length > 1 && (
              <View role="group" aria-label="Filter by partner" style={styles.filterRow}>
                {[
                  { id: '', label: 'ALL PARTNERS' },
                  ...partners.map((p) => ({
                    id: p.id,
                    label: p.displayName.toUpperCase(),
                  })),
                ].map((item) => {
                  const selected = filterPartnerId === item.id;
                  return (
                    <Pressable
                      key={item.id || 'all'}
                      role="button"
                      aria-pressed={selected}
                      onPress={() => onSelectFilterPartner(item.id)}
                      style={[
                        styles.filterChip,
                        {
                          borderColor: selected
                            ? palette.accentBorder
                            : palette.border,
                          backgroundColor: selected
                            ? palette.accentSoft
                            : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterLabel,
                          { color: selected ? palette.accent : palette.textMuted },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          {loading ? (
            <Text style={[styles.emptyCopy, { color: palette.textMuted }]}>
              loading quests...
            </Text>
          ) : visibleFavors.length === 0 ? (
            <View
              style={[
                styles.emptyBox,
                {
                  backgroundColor: palette.surfaceInset,
                  borderColor: palette.borderSubtle,
                },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: palette.textSecondary }]}>
                {favors.length === 0 ? 'NO QUESTS YET' : 'NO MATCHING QUESTS'}
              </Text>
              <Text style={[styles.emptyCopy, { color: palette.textMuted }]}>
                {favors.length === 0
                  ? 'Post a quest request or offer something nice for your partner.'
                  : 'Try switching the status filter above.'}
              </Text>
            </View>
          ) : (
            <View style={[styles.grid, isWideGrid && styles.gridWide]}>
              {visibleFavors.map((favor) => (
                <View
                  key={favor.id}
                  style={isWideGrid ? styles.gridCellWide : undefined}
                >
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

      {!isDesktop && <RecentActivity favors={favors} palette={palette} />}
    </View>
  );
}

const styles = StyleSheet.create({
  pageStack: {
    gap: 14,
  },
  topSection: {
    gap: 14,
  },
  topSectionDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  heroPanel: {
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  heroPanelDesktop: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 20,
    gap: 18,
  },
  activityDesktopWrap: {
    width: 318,
  },
  activityDesktopWide: {
    width: 356,
  },
  activityCardDesktop: {
    flex: 1,
  },
  heroLeft: {
    gap: 10,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  liveDot: {
    width: 6,
    height: 6,
  },
  liveText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  heroHeadline: {
    fontFamily: MONO_FONT,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 12,
    justifyContent: 'space-around',
    gap: 18,
  },
  statBlock: {
    alignItems: 'center',
    gap: 2,
  },
  statNum: {
    fontFamily: MONO_FONT,
    fontSize: 18,
    fontWeight: '900',
  },
  statLabel: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  calloutRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  calloutText: {
    flex: 1,
    minWidth: 200,
    fontSize: 13,
    lineHeight: 19,
  },
  boardBody: {
    gap: 12,
  },
  filterBar: {
    gap: 8,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  filterLabel: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  filterCount: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
  },
  emptyBox: {
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 5,
  },
  emptyTitle: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  emptyCopy: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 17,
  },
  grid: {
    gap: 10,
  },
  gridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridCellWide: {
    width: '49%',
  },
});
