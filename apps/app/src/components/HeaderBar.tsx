import type { User } from '@favory/api';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PIXEL_FONT, type Palette } from '../theme/palette';

interface HeaderBarProps {
  user: User | null;
  palette: Palette;
  onEditDisplayName?: () => void;
  onLogout: () => void;
}

export function HeaderBar({
  user,
  palette,
  onEditDisplayName,
  onLogout,
}: HeaderBarProps) {
  return (
    <View
      role="banner"
      style={[
        styles.barOuter,
        { backgroundColor: palette.bezelBg, borderBottomColor: palette.border },
      ]}
    >
      <View style={styles.bar}>
        <View style={styles.brandGroup}>
          <View
            aria-hidden
            style={[
              styles.logoTile,
              { backgroundColor: palette.butter, borderColor: palette.bezelText },
            ]}
          >
            <Text style={styles.logoHeart}>💖</Text>
          </View>
          <Text
            role="heading"
            aria-level={1}
            style={[styles.title, { color: palette.bezelText }]}
          >
            PARTNERQUEST
          </Text>
        </View>

        {user && (
          <View style={styles.rightGroup}>
            {!user.needsDisplayName && (
              <Pressable
                role="button"
                aria-label="Edit display name"
                onPress={onEditDisplayName}
                disabled={!onEditDisplayName}
                style={[
                  styles.userChip,
                  { backgroundColor: palette.bezelChip, borderColor: palette.lavender },
                ]}
              >
                <Text
                  style={[
                    styles.p1Tag,
                    { backgroundColor: palette.lavender, color: palette.accentContrast },
                  ]}
                >
                  P1
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.userName, { color: palette.bezelText }]}
                >
                  {user.displayName}
                </Text>
              </Pressable>
            )}

            <Pressable
              role="button"
              aria-label="Sign out"
              onPress={onLogout}
              style={[styles.exitBtn, { borderColor: palette.rose }]}
            >
              <Text style={[styles.exitText, { color: palette.rose }]}>EXIT</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barOuter: { borderBottomWidth: 2, width: '100%' },
  bar: {
    width: '100%',
    maxWidth: 1240,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  brandGroup: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoTile: { width: 34, height: 34, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  logoHeart: { fontSize: 18, fontWeight: '900' },
  title: { fontFamily: PIXEL_FONT, fontSize: 15, fontWeight: '900', letterSpacing: 0.8 },
  rightGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  userChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingRight: 8,
    paddingLeft: 4,
    paddingVertical: 4,
    borderWidth: 2,
    maxWidth: 150,
  },
  p1Tag: { fontFamily: PIXEL_FONT, fontSize: 9, fontWeight: '900', paddingHorizontal: 4, paddingVertical: 1 },
  userName: { fontSize: 12, fontWeight: '700', flexShrink: 1 },
  exitBtn: { paddingHorizontal: 9, paddingVertical: 5, borderWidth: 2 },
  exitText: { fontFamily: PIXEL_FONT, fontSize: 10, fontWeight: '800' },
});
