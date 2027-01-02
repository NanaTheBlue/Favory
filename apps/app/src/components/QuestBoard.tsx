import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { IS_WEB } from '../services/api';
import {
  useFavorsQuery,
  usePartnersQuery,
  useUpdateFavorStatus,
  useWorkspaceSync,
} from '../services/queries';
import { mono } from '../theme/palette';
import { computeCoopStats } from '../utils/coop-stats';
import { FavorTicket } from './FavorTicket';
import { ActionButton, Chip, NoPartnerPanel, Panel, StatusDot } from './Panel';
import {
  getFavorActivityDayKey,
  RecentActivity,
  type SelectedActivityDay,
} from './RecentActivity';

type StatusFilter = 'all' | 'pending' | 'accepted' | 'done';

export function QuestBoard() {
  const { user } = useAuth();
  const { palette } = useTheme();
  const { favors: allFavors, loading } = useFavorsQuery();
  const { partners } = usePartnersQuery();
  const { refreshing, refresh } = useWorkspaceSync();
  const updateStatus = useUpdateFavorStatus();
  const { partnerId } = useLocalSearchParams<{ partnerId?: string }>();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isDesktop = width >= 900;
  const isWideGrid = width >= 1080;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedDay, setSelectedDay] = useState<SelectedActivityDay | null>(null);

  function handleSelectDay(day: SelectedActivityDay | null) {
    setSelectedDay(day);
    if (day) setStatusFilter('all');
  }

  const rawPartnerId = typeof partnerId === 'string' ? partnerId : '';
  const filterPartnerId = partners.some((p) => p.id === rawPartnerId)
    ? rawPartnerId
    : '';
  const favors = filterPartnerId
    ? allFavors.filter(
        (f) => f.requesterId === filterPartnerId || f.recipientId === filterPartnerId
      )
    : allFavors;

  const waitingCount = favors.filter((f) => f.status === 'pending').length;
  const activeCount = favors.filter((f) => f.status === 'accepted').length;
  const doneCount = favors.filter((f) => f.status === 'completed').length;
  const coopStats = useMemo(() => computeCoopStats(favors), [favors]);

  const visibleFavors = favors.filter((f) => {
    if (selectedDay && getFavorActivityDayKey(f) !== selectedDay.key) {
      return false;
    }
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

  const showPairBanner = partners.length === 0 && !loading;
  // Budget remaining mobile viewport height for RecentActivity so the main page fits without scrolling
  const mobileActivityMaxHeight = !isDesktop
    ? Math.max(
        165,
        height -
          insets.top -
          insets.bottom -
          (48 + // MobileTopBar
            20 + // AppShell vertical scroll padding
            132 + // compact Hero + stats
            (showPairBanner ? 54 : 0) +
            (visibleFavors.length === 0 ? 148 : 176) +
            (showPairBanner ? 24 : 16))
      )
    : undefined;

  return (
    <View style={[styles.pageStack, !isDesktop && styles.pageStackMobile]}>
      <View style={[styles.topSection, isDesktop && styles.topSectionDesktop]}>
        <View
          style={[
            styles.heroPanel,
            isDesktop ? styles.heroPanelDesktop : styles.heroPanelMobile,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={[styles.heroLeft, !isDesktop && styles.heroLeftMobile]}>
            <View style={styles.heroTopRow}>
              <View style={styles.liveRow}>
                <StatusDot
                  color={partners.length > 0 ? palette.green : palette.amber}
                />
                <Text
                  numberOfLines={1}
                  style={[styles.liveText, { color: palette.textMuted }]}
                >
                  {partners.length > 0
                    ? `LIVE · ${partners.length} LINKED ${partners.length === 1 ? 'PARTNER' : 'PARTNERS'}`
                    : 'READY · NO PARTNER LINKED YET'}
                </Text>
              </View>

              <View
                accessible
                accessibilityLabel={
                  coopStats.streakWeeks === 0
                    ? 'No active weekly co-op streak yet'
                    : coopStats.litThisWeek
                      ? `${coopStats.streakWeeks} week co-op streak, active this week`
                      : `${coopStats.streakWeeks} week co-op streak, complete a quest this week to keep it lit`
                }
                style={[
                  styles.streakPill,
                  {
                    backgroundColor: coopStats.litThisWeek
                      ? palette.amberSoft
                      : palette.surfaceInset,
                    borderColor:
                      coopStats.streakWeeks > 0
                        ? palette.amberBorder
                        : palette.border,
                    opacity:
                      coopStats.litThisWeek
                        ? 1
                        : coopStats.streakWeeks > 0
                          ? 0.78
                          : 0.55,
                  },
                ]}
              >
                <Text style={styles.streakFlame}>🔥</Text>
                <Text
                  style={[
                    styles.streakCount,
                    {
                      color:
                        coopStats.streakWeeks > 0
                          ? palette.amber
                          : palette.textMuted,
                    },
                  ]}
                >
                  {`${coopStats.streakWeeks}W`}
                </Text>
              </View>
            </View>

            <Text
              style={[
                styles.heroHeadline,
                !isDesktop && styles.heroHeadlineMobile,
                { color: palette.text },
              ]}
            >
              QUEST BOARD
            </Text>

            <View style={styles.heroActions}>
              <ActionButton
                size={isDesktop ? 'sm' : 'xs'}
                variant="primary"
                label="+ NEW QUEST"
                onPress={() => router.push('/new')}
              />
              <ActionButton
                size={isDesktop ? 'sm' : 'xs'}
                variant="secondary"
                label={`PARTNERS (${partners.length})`}
                onPress={() => router.push('/partners')}
              />
              {IS_WEB && (
                <ActionButton
                  size={isDesktop ? 'sm' : 'xs'}
                  variant="secondary"
                  disabled={refreshing}
                  label={refreshing ? 'SYNCING...' : '↻ SYNC'}
                  onPress={() => void refresh()}
                />
              )}
            </View>
          </View>

          <View
            style={[
              styles.statsRow,
              !isDesktop && styles.statsRowMobile,
              { borderTopColor: palette.borderSubtle },
            ]}
          >
            {[
              { num: waitingCount, label: 'WAITING', color: palette.amber },
              { num: activeCount, label: 'ACTIVE', color: palette.green },
              { num: doneCount, label: 'DONE', color: palette.textSecondary },
              {
                num: `${coopStats.asks}/${coopStats.offers}`,
                label: 'ASK/OFFER',
                color: palette.accent,
              },
            ].map((stat) => (
              <View key={stat.label} style={styles.statBlock}>
                <Text
                  style={[
                    styles.statNum,
                    !isDesktop && styles.statNumMobile,
                    { color: stat.color },
                  ]}
                >
                  {stat.num}
                </Text>
                <Text style={[styles.statLabel, { color: palette.textMuted }]}>
                  {stat.label}
                </Text>
              </View>
            ))}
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
              selectedDayKey={selectedDay?.key ?? null}
              onSelectDay={handleSelectDay}
              style={styles.activityCardDesktop}
            />
          </View>
        )}
      </View>

      {showPairBanner && (
        <NoPartnerPanel
          title="PAIR UP FIRST"
          compact={!isDesktop}
          message={
            isDesktop
              ? 'Generate a single-use invite link in Partners (or paste a code from your partner) to start trading quests together.'
              : 'Link a partner via invite code to start trading quests.'
          }
          onOpenPartners={() => router.push('/partners')}
        />
      )}

      <Panel
        title="QUESTS"
        compact={!isDesktop}
        meta={`${visibleFavors.length} ${visibleFavors.length === 1 ? 'LISTING' : 'LISTINGS'}`}
      >
        <View style={[styles.boardBody, !isDesktop && styles.boardBodyMobile]}>
          <View style={styles.filterBar}>
            <View role="group" aria-label="Filter by status" style={styles.filterRow}>
              {statusTabs.map((tab) => (
                <Chip
                  key={tab.key}
                  label={tab.label}
                  count={tab.count}
                  tone="green"
                  selected={statusFilter === tab.key}
                  onPress={() => setStatusFilter(tab.key)}
                />
              ))}
              {selectedDay && (
                <Chip
                  label={`${selectedDay.label} ×`}
                  tone="amber"
                  selected
                  onPress={() => setSelectedDay(null)}
                />
              )}
            </View>

            {partners.length > 1 && (
              <View role="group" aria-label="Filter by partner" style={styles.filterRow}>
                {[
                  { id: '', label: 'ALL PARTNERS' },
                  ...partners.map((p) => ({
                    id: p.id,
                    label: p.displayName.toUpperCase(),
                  })),
                ].map((item) => (
                  <Chip
                    key={item.id || 'all'}
                    label={item.label}
                    tone="accent"
                    selected={filterPartnerId === item.id}
                    onPress={() =>
                      router.replace(
                        item.id
                          ? { pathname: '/', params: { partnerId: item.id } }
                          : '/'
                      )
                    }
                  />
                ))}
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
                !isDesktop && styles.emptyBoxMobile,
                {
                  backgroundColor: palette.surfaceInset,
                  borderColor: palette.borderSubtle,
                },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: palette.textSecondary }]}>
                {selectedDay
                  ? `NO QUESTS ON ${selectedDay.label}`
                  : favors.length === 0
                    ? 'NO QUESTS YET'
                    : 'NO MATCHING QUESTS'}
              </Text>
              <Text style={[styles.emptyCopy, { color: palette.textMuted }]}>
                {selectedDay
                  ? 'Tap the date chip above or the heatmap square to show all days.'
                  : favors.length === 0
                    ? 'Post a quest request or offer something nice for your partner.'
                    : 'Try switching the status filter above.'}
              </Text>
            </View>
          ) : (
            <View style={[styles.grid, isWideGrid && styles.gridWide]}>
              {visibleFavors.map((favor) => {
                const otherPartnerId =
                  favor.requesterId === user?.id
                    ? favor.recipientId
                    : favor.requesterId;
                const canRepeat = partners.some((p) => p.id === otherPartnerId);
                return (
                  <View
                    key={favor.id}
                    style={isWideGrid ? styles.gridCellWide : undefined}
                  >
                    <FavorTicket
                      favor={favor}
                      busy={
                        updateStatus.isPending &&
                        updateStatus.variables?.favorId === favor.id
                      }
                      onUpdateStatus={(favorId, status, note) =>
                        updateStatus.mutate({ favorId, status, note })
                      }
                      onRepeat={
                        canRepeat
                          ? (item) =>
                              router.push({
                                pathname: '/new',
                                params: { repeat: item.id },
                              })
                          : undefined
                      }
                    />
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </Panel>

      {!isDesktop && (
        <RecentActivity
          favors={favors}
          selectedDayKey={selectedDay?.key ?? null}
          onSelectDay={handleSelectDay}
          compact
          maxHeight={mobileActivityMaxHeight}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pageStack: { gap: 14 },
  pageStackMobile: { gap: 8 },
  topSection: { gap: 14 },
  topSectionDesktop: { flexDirection: 'row', alignItems: 'stretch' },
  heroPanel: { borderWidth: 1, padding: 16, gap: 14 },
  heroPanelMobile: { padding: 11, gap: 9 },
  heroPanelDesktop: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 20,
    gap: 18,
  },
  activityDesktopWrap: { width: 318 },
  activityDesktopWide: { width: 356 },
  activityCardDesktop: { flex: 1 },
  heroLeft: { gap: 10 },
  heroLeftMobile: { gap: 6 },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  liveText: mono(10, '700', 1, { flexShrink: 1 }),
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
    flexShrink: 0,
  },
  streakFlame: { fontSize: 11, lineHeight: 14 },
  streakCount: mono(10, '800', 0.6),
  heroHeadline: mono(20, '900', 0.9),
  heroHeadlineMobile: { fontSize: 17 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 12,
    justifyContent: 'space-around',
    gap: 12,
  },
  statsRowMobile: { paddingTop: 8, gap: 8 },
  statBlock: { alignItems: 'center', gap: 2 },
  statNum: mono(18, '900'),
  statNumMobile: { fontSize: 15 },
  statLabel: mono(9, '700', 0.8),
  boardBody: { gap: 12 },
  boardBodyMobile: { gap: 8 },
  filterBar: { gap: 8 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  emptyBox: { borderWidth: 1, padding: 24, alignItems: 'center', gap: 5 },
  emptyBoxMobile: { paddingVertical: 12, paddingHorizontal: 14, gap: 3 },
  emptyTitle: mono(11, '800', 0.9),
  emptyCopy: mono(11, '400', undefined, { textAlign: 'center', lineHeight: 17 }),
  grid: { gap: 10 },
  gridWide: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridCellWide: { width: '49%' },
});
