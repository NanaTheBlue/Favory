import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { ACCENT_KEYS, ACCENT_PRESETS, MONO_FONT } from '../theme/palette';
import { ActionButton, FieldInput, FormContainer, Panel } from './Panel';

function formatSyncedTime(timestamp: number | null): string {
  if (!timestamp) return 'Not synced yet';
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function SettingsView() {
  const { user, submitting, updateDisplayName, clearError } = useAuth();
  const { palette, accentKey, setAccentKey } = useTheme();
  const workspace = useWorkspace();

  const currentName = user?.displayName ?? '';
  const [displayName, setDisplayName] = useState(currentName);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDisplayName(currentName);
  }, [currentName]);

  const trimmed = displayName.trim();
  const nameChanged = trimmed.length > 0 && trimmed !== currentName;
  const activePreset = ACCENT_PRESETS[accentKey];

  async function handleSaveName() {
    if (submitting || !nameChanged) return;
    setSavedNotice(false);
    clearError();
    const ok = await updateDisplayName(trimmed);
    if (ok) {
      workspace.reloadFavorsSilent();
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    }
  }

  return (
    <View style={styles.stack}>
      <Panel title="APPEARANCE" meta={activePreset.label}>
        <View style={styles.sectionBody}>
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            accent color used for active tabs, highlights, and primary actions.
          </Text>
          <View
            role="radiogroup"
            aria-label="Accent theme"
            style={styles.themeGrid}
          >
            {ACCENT_KEYS.map((key) => {
              const preset = ACCENT_PRESETS[key];
              const active = accentKey === key;
              return (
                <Pressable
                  key={key}
                  role="radio"
                  aria-label={`${preset.label} accent`}
                  aria-checked={active}
                  onPress={() => setAccentKey(key)}
                  style={[
                    styles.themeCard,
                    {
                      borderColor: active ? preset.border : palette.border,
                      backgroundColor: active
                        ? preset.soft
                        : palette.surfaceInset,
                    },
                  ]}
                >
                  <View style={styles.themeCardTop}>
                    <View
                      style={[
                        styles.themeSwatch,
                        { backgroundColor: preset.solid },
                      ]}
                    />
                    <Text
                      style={[
                        styles.themeLabel,
                        { color: active ? palette.text : palette.textSecondary },
                      ]}
                    >
                      {preset.label}
                    </Text>
                    {active && (
                      <Text style={[styles.activeTag, { color: preset.solid }]}>
                        ACTIVE
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.themeHex, { color: palette.textDim }]}>
                    {preset.solid}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Panel>

      <Panel
        title="PROFILE"
        meta={savedNotice ? 'SAVED ✓' : 'DISPLAY NAME'}
      >
        <FormContainer gap={12} onSubmit={() => void handleSaveName()}>
          <FieldInput
            label="Display name"
            name="name"
            required
            value={displayName}
            onChangeText={(next) => {
              setDisplayName(next);
              if (savedNotice) setSavedNotice(false);
            }}
            placeholder={currentName || 'Alex'}
            maxLength={60}
            autoCapitalize="words"
            autoComplete="name"
            importantForAutofill="yes"
            textContentType="name"
            enterKeyHint="done"
            editable={!submitting}
            onSubmitEditing={() => void handleSaveName()}
          />
          <View style={styles.profileFooter}>
            <Text style={[styles.hint, { color: palette.textMuted, flex: 1 }]}>
              shown to your partner on quests and push alerts.
            </Text>
            <View style={styles.saveBtnWrap}>
              <ActionButton
                submit
                size="sm"
                variant="primary"
                disabled={submitting || !nameChanged}
                label={submitting ? 'SAVING...' : 'SAVE NAME'}
                onPress={() => void handleSaveName()}
              />
            </View>
          </View>
        </FormContainer>
      </Panel>

      <Panel
        title="SYNC"
        meta={workspace.syncing || workspace.refreshing ? 'SYNCING' : 'SYNCED'}
        dotColor={
          workspace.syncing || workspace.refreshing
            ? palette.amber
            : palette.green
        }
      >
        <View style={styles.rowBetween}>
          <View style={styles.infoCol}>
            <Text style={[styles.infoValue, { color: palette.text }]}>
              {workspace.partners.length}{' '}
              {workspace.partners.length === 1 ? 'PARTNER' : 'PARTNERS'} ·{' '}
              {workspace.favors.length}{' '}
              {workspace.favors.length === 1 ? 'QUEST' : 'QUESTS'}
            </Text>
            <Text style={[styles.infoMeta, { color: palette.textMuted }]}>
              LAST SYNCED · {formatSyncedTime(workspace.lastSyncedAt)}
            </Text>
          </View>
          <ActionButton
            size="sm"
            variant="secondary"
            disabled={workspace.syncing || workspace.refreshing}
            label={
              workspace.syncing || workspace.refreshing
                ? 'SYNCING...'
                : '↻ SYNC NOW'
            }
            onPress={() => void workspace.handleRefresh()}
          />
        </View>
      </Panel>

      {user && (
        <Panel title="ACCOUNT" meta="SESSION">
          <View style={styles.rowBetween}>
            <View style={styles.infoCol}>
              <Text style={[styles.infoLabel, { color: palette.textMuted }]}>
                SIGNED IN AS
              </Text>
              <Text style={[styles.infoValue, { color: palette.text }]}>
                {user.email}
              </Text>
            </View>
            <ActionButton
              size="sm"
              variant="danger"
              label="LOG OUT"
              onPress={() => void workspace.handleLogout()}
            />
          </View>
        </Panel>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 14,
    width: '100%',
    maxWidth: 680,
  },
  sectionBody: {
    gap: 12,
  },
  hint: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 17,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  themeCard: {
    flexGrow: 1,
    minWidth: 132,
    borderWidth: 1,
    borderRadius: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  themeCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  themeSwatch: {
    width: 10,
    height: 10,
  },
  themeLabel: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
    flex: 1,
  },
  activeTag: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  themeHex: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  profileFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  saveBtnWrap: {
    minWidth: 116,
  },
  rowBetween: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  infoCol: {
    gap: 3,
    flex: 1,
    minWidth: 180,
  },
  infoLabel: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  infoValue: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  infoMeta: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
