import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import {
  useFavorsQuery,
  usePartnersQuery,
  useWorkspaceSync,
} from '../services/queries';
import { mono } from '../theme/palette';
import { StatusDot } from './Panel';

function formatAge(timestamp: number | null, nowMs: number): string {
  if (!timestamp) return '--';
  const sec = Math.max(0, Math.floor((nowMs - timestamp) / 1000));
  if (sec < 3) return 'now';
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h`;
}

export function LiveStatusOverlay() {
  const { palette } = useTheme();
  const { partners } = usePartnersQuery();
  const { favors } = useFavorsQuery();
  const { syncing, lastSyncedAt, syncSilent } = useWorkspaceSync();
  const router = useRouter();
  const [expanded, setExpanded] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Tick elapsed time once per second only while expanded
  useEffect(() => {
    if (!expanded) return;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [expanded]);

  const openFavors = favors.filter(
    (f) => f.status === 'pending' || f.status === 'accepted'
  );
  const ageLabel = formatAge(lastSyncedAt, nowMs);

  if (!expanded) {
    return (
      <View pointerEvents="box-none" style={styles.anchor}>
        <Pressable
          role="button"
          aria-label="Open live status overlay"
          onPress={() => setExpanded(true)}
          style={[
            styles.collapsedPill,
            {
              backgroundColor: 'rgba(18, 17, 23, 0.94)',
              borderColor: palette.borderStrong,
            },
          ]}
        >
          <StatusDot color={syncing ? palette.amber : palette.accent} />
          <Text style={[styles.pillTitle, { color: palette.text }]}>LIVE</Text>
          <Text style={[styles.pillMeta, { color: palette.green }]}>
            {openFavors.length} OPEN
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View pointerEvents="box-none" style={styles.anchor}>
      <View
        role="region"
        aria-label="Live sync status"
        style={[
          styles.panel,
          {
            backgroundColor: 'rgba(16, 15, 21, 0.95)',
            borderColor: palette.borderStrong,
          },
        ]}
      >
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <View style={styles.headerLeft}>
            <StatusDot color={syncing ? palette.amber : palette.accent} />
            <Text style={[styles.headerTitle, { color: palette.text }]}>LIVE</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              role="button"
              aria-label="Sync now"
              disabled={syncing}
              onPress={() => void syncSilent()}
              style={styles.iconBtn}
            >
              <Text
                style={[
                  styles.iconGlyph,
                  { color: syncing ? palette.amber : palette.textMuted },
                ]}
              >
                ↻
              </Text>
            </Pressable>
            <Pressable
              role="button"
              aria-label="Minimize live overlay"
              onPress={() => setExpanded(false)}
              style={styles.iconBtn}
            >
              <Text style={[styles.iconGlyph, { color: palette.textMuted }]}>×</Text>
            </Pressable>
          </View>
        </View>

        <View>
          {partners.length === 0 ? (
            <View
              style={[styles.row, { borderBottomColor: palette.borderSubtle }]}
            >
              <View style={styles.rowLeft}>
                <Text style={[styles.glyph, { color: palette.amber }]}>·</Text>
                <Text style={[styles.rowName, { color: palette.textSecondary }]}>
                  NO PARTNERS
                </Text>
              </View>
              <Text style={[styles.rowStatus, { color: palette.textDim }]}>
                IDLE
              </Text>
            </View>
          ) : (
            partners.slice(0, 6).map((partner) => {
              const partnerOpen = openFavors.filter(
                (f) =>
                  f.requesterId === partner.id || f.recipientId === partner.id
              ).length;
              return (
                <Pressable
                  key={partner.partnershipId}
                  role="button"
                  aria-label={`Filter quests for ${partner.displayName}`}
                  onPress={() =>
                    router.push({
                      pathname: '/',
                      params: { partnerId: partner.id },
                    })
                  }
                  style={[
                    styles.row,
                    { borderBottomColor: palette.borderSubtle },
                  ]}
                >
                  <View style={styles.rowLeft}>
                    <Text style={[styles.glyph, { color: palette.green }]}>✓</Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.rowName, { color: palette.text }]}
                    >
                      {partner.displayName.toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.rowRight}>
                    <Text style={[styles.rowCount, { color: palette.text }]}>
                      {partnerOpen}
                    </Text>
                    <Text
                      style={[
                        styles.rowStatus,
                        {
                          color:
                            partnerOpen > 0 ? palette.green : palette.textMuted,
                        },
                      ]}
                    >
                      {partnerOpen > 0 ? 'OPEN' : 'CLEAR'}
                    </Text>
                    <Text style={[styles.rowAge, { color: palette.textDim }]}>
                      {ageLabel}
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )}

          <View style={styles.rowBase}>
            <View style={styles.rowLeft}>
              <Text
                style={[
                  styles.glyph,
                  { color: syncing ? palette.amber : palette.green },
                ]}
              >
                {syncing ? '·' : '✓'}
              </Text>
              <Text style={[styles.footerLabel, { color: palette.textMuted }]}>
                QUEST FEED
              </Text>
            </View>
            <View style={styles.rowRight}>
              <Text
                style={[
                  styles.rowStatus,
                  { color: syncing ? palette.amber : palette.green },
                ]}
              >
                {syncing ? 'SYNCING' : 'SYNCED'}
              </Text>
              <Text style={[styles.rowAge, { color: palette.textDim }]}>
                {ageLabel}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', right: 14, bottom: 16, zIndex: 30 },
  collapsedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pillTitle: mono(10, '800', 1),
  pillMeta: mono(10, '700', 0.6),
  panel: { width: 264, borderWidth: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  headerTitle: mono(10, '800', 1.1),
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: { paddingHorizontal: 4, paddingVertical: 1 },
  iconGlyph: mono(13, '700'),
  rowBase: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1, minWidth: 0 },
  glyph: mono(11, '800', undefined, { width: 11, textAlign: 'center' }),
  rowName: mono(10, '700', 0.6, { flexShrink: 1 }),
  footerLabel: mono(10, '600', 0.6),
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowCount: mono(10, '800'),
  rowStatus: mono(9, '700', 0.6),
  rowAge: mono(9, '600', undefined, { minWidth: 22, textAlign: 'right' }),
});
