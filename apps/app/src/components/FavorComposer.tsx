import type { FavorCategory, FavorRole } from '@favory/api';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useCreateFavor, usePartnersQuery } from '../services/queries';
import { getCategoryLabel, mono } from '../theme/palette';
import {
  DUE_PRESETS,
  type DuePresetKey,
  formatDuePreview,
  resolveDuePresetIso,
} from '../utils/due-dates';
import {
  ActionButton,
  Chip,
  FieldInput,
  FormContainer,
  NoPartnerPanel,
  Panel,
} from './Panel';

const CATEGORIES: readonly FavorCategory[] = [
  'general',
  'errand',
  'chore',
  'ride',
  'food',
  'other',
];

export function FavorComposer() {
  const { palette } = useTheme();
  const { partners } = usePartnersQuery();
  const createFavor = useCreateFavor();
  const { partnerId } = useLocalSearchParams<{ partnerId?: string }>();
  const router = useRouter();
  const paramPartnerId = typeof partnerId === 'string' ? partnerId : '';
  const [selectedPartnerId, setSelectedPartnerId] = useState(paramPartnerId);
  const [role, setRole] = useState<FavorRole>('request');
  const [category, setCategory] = useState<FavorCategory>('general');
  const [duePreset, setDuePreset] = useState<DuePresetKey>('none');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const submitting = createFavor.isPending;
  const duePreview = formatDuePreview(duePreset);

  useEffect(() => {
    if (paramPartnerId) setSelectedPartnerId(paramPartnerId);
  }, [paramPartnerId]);

  if (partners.length === 0) {
    return (
      <View style={styles.wrap}>
        <NoPartnerPanel
          title="NEW QUEST"
          meta="NO PARTNER"
          message="Pair up with a partner using an invite link before posting a quest."
          onOpenPartners={() => router.push('/partners')}
        />
      </View>
    );
  }

  const effectivePartnerId = partners.some((p) => p.id === selectedPartnerId)
    ? selectedPartnerId
    : partners.some((p) => p.id === paramPartnerId)
      ? paramPartnerId
      : partners[0]!.id;

  function handleSubmit() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !effectivePartnerId || submitting) return;

    createFavor.mutate(
      {
        partnerId: effectivePartnerId,
        role,
        category,
        dueAt: resolveDuePresetIso(duePreset),
        title: trimmedTitle,
        description: description.trim(),
      },
      {
        onSuccess: () => {
          setTitle('');
          setDescription('');
          setCategory('general');
          setDuePreset('none');
          router.push('/');
        },
      }
    );
  }

  return (
    <View style={styles.wrap}>
      <Panel
        title="NEW QUEST"
        meta={role === 'offer' ? 'OFFER' : 'REQUEST'}
        dotColor={role === 'offer' ? palette.green : palette.accent}
      >
        <FormContainer onSubmit={handleSubmit} gap={14}>
          <View
            role="group"
            aria-label="Quest direction"
            style={styles.roleRow}
          >
            <ActionButton
              size="sm"
              variant={role === 'request' ? 'accentOutline' : 'secondary'}
              selected={role === 'request'}
              label="ASK PARTNER"
              style={styles.flexOne}
              onPress={() => setRole('request')}
            />
            <ActionButton
              size="sm"
              variant={role === 'offer' ? 'success' : 'secondary'}
              selected={role === 'offer'}
              label="OFFER QUEST"
              style={styles.flexOne}
              onPress={() => setRole('offer')}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: palette.textMuted }]}>PARTNER</Text>
            <View role="group" aria-label="Choose partner" style={styles.chips}>
              {partners.map((partner) => (
                <Chip
                  key={partner.id}
                  label={partner.displayName.toUpperCase()}
                  tone="accent"
                  selected={partner.id === effectivePartnerId}
                  onPress={() => setSelectedPartnerId(partner.id)}
                />
              ))}
            </View>
          </View>

          <FieldInput
            label={role === 'request' ? 'What do you need?' : 'What are you offering?'}
            name="title"
            required
            value={title}
            onChangeText={setTitle}
            maxLength={120}
            enterKeyHint="next"
            editable={!submitting}
            placeholder={
              role === 'request'
                ? 'Grab iced matcha on the way home?'
                : 'Cook dinner tonight'
            }
          />

          <View style={styles.field}>
            <Text style={[styles.label, { color: palette.textMuted }]}>CATEGORY</Text>
            <View role="group" aria-label="Quest category" style={styles.chips}>
              {CATEGORIES.map((catKey) => (
                <Chip
                  key={catKey}
                  label={getCategoryLabel(catKey)}
                  tone="green"
                  selected={category === catKey}
                  disabled={submitting}
                  onPress={() => setCategory(catKey)}
                />
              ))}
            </View>
          </View>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                DUE (OPTIONAL)
              </Text>
              {duePreview && (
                <Text style={[styles.duePreview, { color: palette.amber }]}>
                  {duePreview}
                </Text>
              )}
            </View>
            <View role="group" aria-label="Due time" style={styles.chips}>
              {DUE_PRESETS.map((preset) => (
                <Chip
                  key={preset.key}
                  label={preset.label}
                  tone="amber"
                  selected={duePreset === preset.key}
                  disabled={submitting}
                  onPress={() => setDuePreset(preset.key)}
                />
              ))}
            </View>
          </View>

          <FieldInput
            label="Note (optional)"
            name="description"
            value={description}
            onChangeText={setDescription}
            maxLength={1000}
            multiline
            numberOfLines={3}
            editable={!submitting}
            placeholder="Extra details or timing..."
            style={styles.textarea}
          />

          <ActionButton
            submit
            variant="primary"
            disabled={submitting || !title.trim()}
            label={
              submitting
                ? 'POSTING...'
                : role === 'request'
                  ? '+ POST QUEST'
                  : '+ POST OFFER'
            }
            onPress={handleSubmit}
          />
        </FormContainer>
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', maxWidth: 640 },
  roleRow: { flexDirection: 'row', gap: 8 },
  flexOne: { flex: 1 },
  field: { gap: 6 },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: mono(10, '700', 0.9),
  duePreview: mono(10, '700', 0.5),
  textarea: { minHeight: 76, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
