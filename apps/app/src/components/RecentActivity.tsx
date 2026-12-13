import type { Favor } from '@favory/api';
import { useMemo, useState } from 'react';
import {
  type LayoutChangeEvent,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { MONO_FONT } from '../theme/palette';

const WEEKS = 13;
const DAYS_PER_WEEK = 7;
const MONTH_NAMES = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

const DAY_ROW_LABELS: Readonly<Record<number, string>> = {
  1: 'TUE',
  3: 'THU',
  5: 'SAT',
};

// 4-step emerald heatmap scale on dark obsidian surface (0, 1, 2-4, 5+)
const HEAT_LEVELS = ['#201e27', '#164a34', '#1f9d63', '#2ef29a'] as const;

interface ActivityCell {
  key: string;
  label: string;
  count: number;
  level: 0 | 1 | 2 | 3;
  isFuture: boolean;
}

interface MonthMarker {
  weekIndex: number;
  label: string;
}

interface RecentActivityProps {
  favors: Favor[];
  style?: StyleProp<ViewStyle>;
}

function parseTimestamp(raw: string): Date | null {
  if (!raw) return null;
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(raw)
    ? `${raw.replace(' ', 'T')}Z`
    : raw;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDayLabel(date: Date): string {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}`;
}

function countToLevel(count: number): 0 | 1 | 2 | 3 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count < 5) return 2;
  return 3;
}

export function RecentActivity({ favors, style }: RecentActivityProps) {
  const { palette } = useTheme();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [trackWidth, setTrackWidth] = useState(0);

  function handleTrackLayout(event: LayoutChangeEvent) {
    const nextWidth = Math.floor(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== trackWidth) {
      setTrackWidth(nextWidth);
    }
  }

  const { columns, monthMarkers, totalCount, cellByKey } = useMemo(() => {
    const countsByDay = new Map<string, number>();

    for (const favor of favors) {
      if (favor.status === 'declined' || favor.status === 'cancelled') continue;
      const sourceTimestamp =
        favor.status === 'completed' ? favor.updatedAt : favor.createdAt;
      const date = parseTimestamp(sourceTimestamp);
      if (!date) continue;
      const key = toLocalDateKey(date);
      countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayMs = today.getTime();
    const mondayOffset = (today.getDay() + 6) % 7;
    const currentWeekMonday = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - mondayOffset
    );
    const gridStart = new Date(
      currentWeekMonday.getFullYear(),
      currentWeekMonday.getMonth(),
      currentWeekMonday.getDate() - (WEEKS - 1) * 7
    );

    const cols: ActivityCell[][] = [];
    const lookup = new Map<string, ActivityCell>();
    const rawMonths: MonthMarker[] = [];
    let sum = 0;

    for (let w = 0; w < WEEKS; w++) {
      const col: ActivityCell[] = [];
      let monthTransition: string | null = null;

      for (let d = 0; d < DAYS_PER_WEEK; d++) {
        const cellDate = new Date(
          gridStart.getFullYear(),
          gridStart.getMonth(),
          gridStart.getDate() + w * 7 + d
        );
        const key = toLocalDateKey(cellDate);
        const isFuture = cellDate.getTime() > todayMs;
        const count = isFuture ? 0 : (countsByDay.get(key) ?? 0);

        if (!isFuture) {
          sum += count;
        }
        if (cellDate.getDate() === 1) {
          monthTransition = MONTH_NAMES[cellDate.getMonth()];
        }

        const cell: ActivityCell = {
          key,
          label: formatDayLabel(cellDate),
          count,
          level: countToLevel(count),
          isFuture,
        };
        col.push(cell);
        lookup.set(key, cell);
      }

      if (w === 0) {
        const startDate = new Date(
          gridStart.getFullYear(),
          gridStart.getMonth(),
          gridStart.getDate()
        );
        rawMonths.push({
          weekIndex: 0,
          label: monthTransition ?? MONTH_NAMES[startDate.getMonth()],
        });
      } else if (monthTransition) {
        rawMonths.push({ weekIndex: w, label: monthTransition });
      }

      cols.push(col);
    }

    // Prevent neighboring month labels from overlapping on short first/last weeks
    const markers: MonthMarker[] = [];
    for (const marker of rawMonths) {
      const prev = markers[markers.length - 1];
      if (!prev) {
        markers.push(marker);
      } else if (marker.weekIndex - prev.weekIndex < 2) {
        if (prev.weekIndex === 0) {
          markers[markers.length - 1] = marker;
        }
      } else if (marker.weekIndex < WEEKS - 1 || marker.weekIndex - prev.weekIndex >= 3) {
        markers.push(marker);
      }
    }

    return {
      columns: cols,
      monthMarkers: markers,
      totalCount: sum,
      cellByKey: lookup,
    };
  }, [favors]);

  const activeKey = hoveredKey ?? selectedKey;
  const activeCell = activeKey ? cellByKey.get(activeKey) ?? null : null;

  const effectiveWidth = trackWidth > 0 ? trackWidth : 284;
  const labelColWidth = effectiveWidth >= 360 ? 30 : 26;
  const labelGap = effectiveWidth >= 360 ? 10 : 8;
  const availableForGrid = Math.max(160, effectiveWidth - labelColWidth - labelGap);
  const cellGap = availableForGrid >= 420 ? 5 : availableForGrid >= 260 ? 4 : 3;
  const rawCellSize = Math.floor(
    (availableForGrid - (WEEKS - 1) * cellGap) / WEEKS
  );
  const cellSize = Math.max(12, Math.min(32, rawCellSize));
  const cellRadius = cellSize >= 22 ? 4 : cellSize >= 16 ? 3 : 2;
  const axisFontSize = cellSize >= 22 ? 10 : 9;
  const monthRowHeight = axisFontSize + 10;
  const step = cellSize + cellGap;
  const gridWidth = WEEKS * cellSize + (WEEKS - 1) * cellGap;
  const legendSize = Math.max(9, Math.min(12, Math.round(cellSize * 0.55)));

  return (
    <View
      role="region"
      aria-label="Recent activity"
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.header,
          {
            backgroundColor: palette.surfaceElevated,
            borderBottomColor: palette.borderSubtle,
          },
        ]}
      >
        <Text
          role="heading"
          aria-level={2}
          style={[styles.headerTitle, { color: palette.textSecondary }]}
        >
          RECENT ACTIVITY
        </Text>
      </View>

      <View style={styles.body}>
        <View style={styles.gridTrack} onLayout={handleTrackLayout}>
          <View style={[styles.gridWrap, { gap: labelGap }]}>
            <View style={[styles.dayLabelsCol, { width: labelColWidth }]}>
              <View style={{ height: monthRowHeight }} />
              <View style={{ gap: cellGap }}>
                {Array.from({ length: DAYS_PER_WEEK }, (_, dayIdx) => (
                  <View
                    key={dayIdx}
                    style={[styles.dayLabelSlot, { height: cellSize }]}
                  >
                    {DAY_ROW_LABELS[dayIdx] ? (
                      <Text
                        style={[
                          styles.axisText,
                          { fontSize: axisFontSize, color: palette.textMuted },
                        ]}
                      >
                        {DAY_ROW_LABELS[dayIdx]}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </View>
            </View>

            <View>
              <View
                style={[
                  styles.monthRow,
                  { width: gridWidth, height: monthRowHeight },
                ]}
              >
                {monthMarkers.map((marker) => {
                  const alignRight =
                    marker.weekIndex === WEEKS - 1 && cellSize < 24;
                  return (
                    <Text
                      key={`${marker.weekIndex}-${marker.label}`}
                      style={[
                        styles.monthLabel,
                        { fontSize: axisFontSize, color: palette.textMuted },
                        alignRight
                          ? { right: 0 }
                          : { left: marker.weekIndex * step },
                      ]}
                    >
                      {marker.label}
                    </Text>
                  );
                })}
              </View>

              <View style={[styles.columnsRow, { gap: cellGap }]}>
                {columns.map((col, weekIdx) => (
                  <View key={weekIdx} style={{ gap: cellGap }}>
                    {col.map((cell) => {
                      const isFocused = activeKey === cell.key;
                      const ariaText = cell.isFuture
                        ? `${cell.label}: upcoming`
                        : `${cell.label}: ${cell.count} ${cell.count === 1 ? 'quest' : 'quests'}`;
                      return (
                        <Pressable
                          key={cell.key}
                          role="button"
                          disabled={cell.isFuture}
                          aria-label={ariaText}
                          onHoverIn={() => {
                            if (!cell.isFuture) setHoveredKey(cell.key);
                          }}
                          onHoverOut={() => {
                            setHoveredKey((prev) =>
                              prev === cell.key ? null : prev
                            );
                          }}
                          onPress={() => {
                            if (cell.isFuture) return;
                            setSelectedKey((prev) =>
                              prev === cell.key ? null : cell.key
                            );
                          }}
                          style={[
                            styles.cell,
                            {
                              width: cellSize,
                              height: cellSize,
                              borderRadius: cellRadius,
                              backgroundColor: HEAT_LEVELS[cell.level],
                              opacity: cell.isFuture ? 0.35 : 1,
                              borderColor: isFocused
                                ? palette.text
                                : 'transparent',
                            },
                          ]}
                        />
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>

        <View
          style={[styles.footer, { borderTopColor: palette.borderSubtle }]}
        >
          <View style={styles.footerLeft}>
            {activeCell ? (
              <>
                <Text style={[styles.totalNum, { color: palette.text }]}>
                  {activeCell.count}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.totalLabel, { color: palette.textMuted }]}
                >
                  {activeCell.count === 1 ? 'QUEST' : 'QUESTS'} ·{' '}
                  {activeCell.label}
                </Text>
              </>
            ) : (
              <>
                <Text style={[styles.totalNum, { color: palette.text }]}>
                  {totalCount}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.totalLabel, { color: palette.textMuted }]}
                >
                  {totalCount === 1 ? 'QUEST' : 'QUESTS'} (90D)
                </Text>
              </>
            )}
          </View>

          <View style={styles.legend}>
            <Text style={[styles.legendText, { color: palette.textMuted }]}>
              1
            </Text>
            <View
              style={[
                styles.legendDot,
                {
                  width: legendSize,
                  height: legendSize,
                  backgroundColor: HEAT_LEVELS[1],
                },
              ]}
            />
            <View
              style={[
                styles.legendDot,
                {
                  width: legendSize,
                  height: legendSize,
                  backgroundColor: HEAT_LEVELS[2],
                },
              ]}
            />
            <View
              style={[
                styles.legendDot,
                {
                  width: legendSize,
                  height: legendSize,
                  backgroundColor: HEAT_LEVELS[3],
                },
              ]}
            />
            <Text style={[styles.legendText, { color: palette.textMuted }]}>
              5+
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 2,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  body: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 14,
  },
  gridTrack: {
    width: '100%',
    alignItems: 'center',
  },
  gridWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  dayLabelsCol: {
    alignItems: 'flex-end',
  },
  dayLabelSlot: {
    justifyContent: 'center',
  },
  axisText: {
    fontFamily: MONO_FONT,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  monthRow: {
    position: 'relative',
  },
  monthLabel: {
    position: 'absolute',
    top: 1,
    fontFamily: MONO_FONT,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  columnsRow: {
    flexDirection: 'row',
  },
  cell: {
    borderWidth: 1,
  },
  footer: {
    borderTopWidth: 1,
    paddingTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexShrink: 1,
  },
  totalNum: {
    fontFamily: MONO_FONT,
    fontSize: 15,
    fontWeight: '800',
  },
  totalLabel: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    borderRadius: 2,
  },
  legendText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
  },
});
