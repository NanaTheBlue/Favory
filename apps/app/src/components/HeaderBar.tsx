import { type Href, usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { ACCENT_KEYS, ACCENT_PRESETS, MONO_FONT } from '../theme/palette';

interface AppSidebarProps {
  isDrawer?: boolean;
  onEditDisplayName?: () => void;
  onCloseDrawer?: () => void;
}

export function AppSidebar({
  isDrawer = false,
  onEditDisplayName,
  onCloseDrawer,
}: AppSidebarProps) {
  const { user } = useAuth();
  const { palette, accentKey, setAccentKey } = useTheme();
  const workspace = useWorkspace();
  const pathname = usePathname();
  const router = useRouter();
  const navItems: Array<{
    href: Href;
    path: string;
    glyph: string;
    label: string;
    count?: number;
  }> = [
    {
      href: '/',
      path: '/',
      glyph: '□',
      label: 'QUESTS',
      count: workspace.favors.length,
    },
    { href: '/new', path: '/new', glyph: '+', label: 'NEW QUEST' },
    {
      href: '/partners',
      path: '/partners',
      glyph: '◇',
      label: 'PARTNERS',
      count: workspace.partners.length,
    },
  ];

  const canNavigate = workspace.workspaceReady;

  return (
    <View
      role="navigation"
      aria-label="Main navigation"
      style={[
        styles.sidebar,
        isDrawer && styles.drawer,
        { backgroundColor: palette.rail, borderRightColor: palette.border },
      ]}
    >
      <View
        style={[
          styles.brandHeader,
          { borderBottomColor: palette.border },
        ]}
      >
        <Text
          role="heading"
          aria-level={1}
          style={[styles.brandTitle, { color: palette.text }]}
        >
          PARTNERQUEST
        </Text>
        {isDrawer && onCloseDrawer && (
          <Pressable
            role="button"
            aria-label="Close menu"
            onPress={onCloseDrawer}
            style={styles.closeBtn}
          >
            <Text style={[styles.closeGlyph, { color: palette.textMuted }]}>×</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.navBody}>
        {canNavigate && (
          <View style={styles.navGroup}>
            <Text style={[styles.groupLabel, { color: palette.textDim }]}>
              // WORKSPACE
            </Text>
            {navItems.map((item) => {
              const active =
                item.path === '/'
                  ? pathname === '/' || pathname === ''
                  : pathname === item.path;
              return (
                <Pressable
                  key={item.path}
                  role="tab"
                  aria-selected={active}
                  onPress={() => {
                    if (!active) router.push(item.href);
                    onCloseDrawer?.();
                  }}
                  style={[
                    styles.navItem,
                    {
                      backgroundColor: active ? palette.accentSoft : 'transparent',
                      borderColor: active ? palette.accentBorder : 'transparent',
                    },
                  ]}
                >
                  <View style={styles.navItemLeft}>
                    <Text
                      style={[
                        styles.navGlyph,
                        { color: active ? palette.accent : palette.textDim },
                      ]}
                    >
                      {item.glyph}
                    </Text>
                    <Text
                      style={[
                        styles.navLabel,
                        { color: active ? palette.accent : palette.textSecondary },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </View>
                  {typeof item.count === 'number' && (
                    <Text
                      style={[
                        styles.navCount,
                        { color: active ? palette.accent : palette.textDim },
                      ]}
                    >
                      {item.count}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.navGroup}>
          <Text style={[styles.groupLabel, { color: palette.textDim }]}>
            // ACCENT THEME
          </Text>
          <View style={styles.swatchRow}>
            {ACCENT_KEYS.map((key) => {
              const preset = ACCENT_PRESETS[key];
              const active = accentKey === key;
              return (
                <Pressable
                  key={key}
                  role="button"
                  aria-label={`${preset.label} accent`}
                  aria-pressed={active}
                  onPress={() => setAccentKey(key)}
                  style={[
                    styles.swatchBtn,
                    {
                      borderColor: active ? palette.text : palette.border,
                      backgroundColor: active ? palette.surfaceElevated : 'transparent',
                    },
                  ]}
                >
                  <View
                    style={[styles.swatchDot, { backgroundColor: preset.solid }]}
                  />
                  <Text
                    style={[
                      styles.swatchLabel,
                      { color: active ? palette.text : palette.textMuted },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {user && (
        <View style={[styles.footer, { borderTopColor: palette.border }]}>
          {!user.needsDisplayName && onEditDisplayName && (
            <Pressable
              role="button"
              aria-label="Edit display name"
              onPress={() => {
                onEditDisplayName();
                onCloseDrawer?.();
              }}
              style={[
                styles.playerBtn,
                {
                  backgroundColor: palette.surfaceElevated,
                  borderColor: palette.border,
                },
              ]}
            >
              <View style={[styles.playerDot, { backgroundColor: palette.green }]} />
              <Text
                numberOfLines={1}
                style={[styles.playerName, { color: palette.text }]}
              >
                {user.displayName}
              </Text>
              <Text style={[styles.editHint, { color: palette.textDim }]}>EDIT</Text>
            </Pressable>
          )}

          <Pressable
            role="button"
            aria-label="Log out"
            onPress={() => {
              onCloseDrawer?.();
              void workspace.handleLogout();
            }}
            style={[styles.logoutBtn, { borderColor: palette.borderStrong }]}
          >
            <Text style={[styles.logoutText, { color: palette.textSecondary }]}>
              LOG OUT
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

interface MobileTopBarProps {
  onOpenDrawer?: () => void;
  onEditDisplayName?: () => void;
}

export function MobileTopBar({
  onOpenDrawer,
  onEditDisplayName,
}: MobileTopBarProps) {
  const { user } = useAuth();
  const { palette } = useTheme();
  const workspace = useWorkspace();
  const pathname = usePathname();
  const router = useRouter();
  const showMenu = Boolean(workspace.workspaceReady && onOpenDrawer);
  const canGoHome = workspace.workspaceReady;

  return (
    <View
      role="banner"
      style={[
        styles.mobileBar,
        { backgroundColor: palette.rail, borderBottomColor: palette.border },
      ]}
    >
      <View style={styles.mobileSide}>
        {showMenu ? (
          <Pressable
            role="button"
            aria-label="Open menu"
            onPress={onOpenDrawer}
            style={[
              styles.menuBtn,
              {
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.borderStrong,
              },
            ]}
          >
            <View aria-hidden style={styles.hamburgerIcon}>
              <View style={[styles.hamburgerBar, { backgroundColor: palette.text }]} />
              <View style={[styles.hamburgerBar, { backgroundColor: palette.text }]} />
              <View style={[styles.hamburgerBar, { backgroundColor: palette.text }]} />
            </View>
          </Pressable>
        ) : (
          <View style={styles.mobilePlaceholder} />
        )}
      </View>

      <View style={styles.mobileCenter}>
        {canGoHome ? (
          <Pressable
            role="button"
            aria-label="Go to quest board"
            onPress={() => {
              if (pathname !== '/') router.push('/');
            }}
          >
            <Text
              role="heading"
              aria-level={1}
              style={[styles.mobileBrand, { color: palette.text }]}
            >
              PARTNERQUEST
            </Text>
          </Pressable>
        ) : (
          <Text
            role="heading"
            aria-level={1}
            style={[styles.mobileBrand, { color: palette.text }]}
          >
            PARTNERQUEST
          </Text>
        )}
      </View>

      <View style={[styles.mobileSide, styles.mobileSideRight]}>
        {user ? (
          !user.needsDisplayName && onEditDisplayName ? (
            <Pressable
              role="button"
              aria-label="Edit display name"
              onPress={onEditDisplayName}
              style={[
                styles.mobileActionBtn,
                {
                  backgroundColor: palette.surfaceElevated,
                  borderColor: palette.borderStrong,
                },
              ]}
            >
              <View style={[styles.playerDot, { backgroundColor: palette.green }]} />
              <Text
                numberOfLines={1}
                style={[styles.mobileActionText, { color: palette.text }]}
              >
                {user.displayName}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              role="button"
              aria-label="Log out"
              onPress={() => void workspace.handleLogout()}
              style={[
                styles.mobileActionBtn,
                {
                  backgroundColor: palette.surfaceElevated,
                  borderColor: palette.borderStrong,
                },
              ]}
            >
              <Text style={[styles.mobileActionText, { color: palette.textSecondary }]}>
                EXIT
              </Text>
            </Pressable>
          )
        ) : (
          <View style={styles.mobilePlaceholder} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 224,
    borderRightWidth: 1,
    justifyContent: 'space-between',
  },
  drawer: {
    width: 256,
    height: '100%',
  },
  brandHeader: {
    height: 52,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandTitle: {
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  closeBtn: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  closeGlyph: {
    fontFamily: MONO_FONT,
    fontSize: 18,
    fontWeight: '700',
  },
  navBody: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 20,
  },
  navGroup: {
    gap: 6,
  },
  groupLabel: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    paddingHorizontal: 6,
    marginBottom: 2,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderWidth: 1,
    borderRadius: 1,
  },
  navItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  navGlyph: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '700',
    width: 14,
    textAlign: 'center',
  },
  navLabel: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  navCount: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  swatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  swatchDot: {
    width: 7,
    height: 7,
  },
  swatchLabel: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  footer: {
    padding: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  playerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
  },
  playerDot: {
    width: 6,
    height: 6,
  },
  playerName: {
    flex: 1,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
  },
  editHint: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  logoutBtn: {
    borderWidth: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  mobileBar: {
    height: 52,
    borderBottomWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mobileSide: {
    minWidth: 72,
    alignItems: 'flex-start',
  },
  mobileSideRight: {
    alignItems: 'flex-end',
  },
  mobilePlaceholder: {
    width: 34,
    height: 34,
  },
  menuBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hamburgerIcon: {
    width: 14,
    gap: 3.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hamburgerBar: {
    width: 14,
    height: 1.5,
  },
  mobileCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  mobileBrand: {
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  mobileActionBtn: {
    maxWidth: 112,
    height: 32,
    paddingHorizontal: 9,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mobileActionText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    flexShrink: 1,
  },
});
