import type { FavorCategory, FavorRole, Partner } from '@favory/api';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CreateFavorPayload } from '../services/api';
import { getCategoryLabel, MONO_FONT, type Palette } from '../theme/palette';
import { ActionButton, FieldInput, FormContainer, Panel } from './Panel';

const CATEGORIES: readonly FavorCategory[] = [
  'general',
  'errand',
  'chore',
  'ride',
  'food',
  'other',
];

interface FavorComposerProps {
  partners: Partner[];
  preferredPartnerId: string;
  submitting: boolean;
  palette: Palette;
  onCreateFavor: (payload: CreateFavorPayload) => Promise<boolean>;
  onOpenPartnersTab: () => void;
}

export function FavorComposer({
  partners,
  preferredPartnerId,
  submitting,
  palette,
  onCreateFavor,
  onOpenPartnersTab,
}: FavorComposerProps) {
  const [selectedPartnerId, setSelectedPartnerId] = useState(preferredPartnerId);
  const [role, setRole] = useState<FavorRole>('request');
  const [category, setCategory] = useState<FavorCategory>('general');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  if (partners.length === 0) {
    return (
      <View style={styles.wrap}>
        <Panel
          title="NEW QUEST"
          meta="NO PARTNER"
          tone="amber"
          dotColor={palette.amber}
          palette={palette}
        >
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyCopy, { color: palette.textSecondary }]}>
              Pair up with a partner using an invite link before posting a quest.
            </Text>
            <ActionButton
              variant="primary"
              label="OPEN PARTNERS →"
              palette={palette}
              onPress={onOpenPartnersTab}
            />
          </View>
        </Panel>
      </View>
    );
  }

  const effectivePartnerId = partners.some((p) => p.id === selectedPartnerId)
    ? selectedPartnerId
    : partners.some((p) => p.id === preferredPartnerId)
      ? preferredPartnerId
      : partners[0]!.id;

  async function handleSubmit() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !effectivePartnerId || submitting) return;

    const ok = await onCreateFavor({
      partnerId: effectivePartnerId,
      role,
      category,
      title: trimmedTitle,
      description: description.trim(),
    });

    if (ok) {
      setTitle('');
      setDescription('');
      setCategory('general');
    }
  }

  return (
    <View style={styles.wrap}>
      <Panel
        title="NEW QUEST"
        meta={role === 'offer' ? 'OFFER' : 'REQUEST'}
        dotColor={role === 'offer' ? palette.green : palette.accent}
        palette={palette}
      >
        <FormContainer onSubmit={() => void handleSubmit()} gap={14}>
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
              palette={palette}
              style={styles.flexOne}
              onPress={() => setRole('request')}
            />
            <ActionButton
              size="sm"
              variant={role === 'offer' ? 'success' : 'secondary'}
              selected={role === 'offer'}
              label="OFFER QUEST"
              palette={palette}
              style={styles.flexOne}
              onPress={() => setRole('offer')}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: palette.textMuted }]}>PARTNER</Text>
            <View role="group" aria-label="Choose partner" style={styles.chips}>
              {partners.map((partner) => {
                const selected = partner.id === effectivePartnerId;
                return (
                  <Pressable
                    key={partner.id}
                    role="button"
                    aria-pressed={selected}
                    onPress={() => setSelectedPartnerId(partner.id)}
                    style={[
                      styles.chip,
                      {
                        borderColor: selected
                          ? palette.accentBorder
                          : palette.border,
                        backgroundColor: selected
                          ? palette.accentSoft
                          : palette.surfaceInset,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? palette.accent : palette.textSecondary },
                      ]}
                    >
                      {partner.displayName.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <FieldInput
            label={role === 'request' ? 'What do you need?' : 'What are you offering?'}
            name="title"
            required
            palette={palette}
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
              {CATEGORIES.map((catKey) => {
                const selected = category === catKey;
                return (
                  <Pressable
                    key={catKey}
                    role="button"
                    aria-pressed={selected}
                    disabled={submitting}
                    onPress={() => setCategory(catKey)}
                    style={[
                      styles.chip,
                      {
                        borderColor: selected
                          ? palette.greenBorder
                          : palette.border,
                        backgroundColor: selected
                          ? palette.greenSoft
                          : palette.surfaceInset,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? palette.green : palette.textMuted },
                      ]}
                    >
                      {getCategoryLabel(catKey)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <FieldInput
            label="Note (optional)"
            name="description"
            palette={palette}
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
            palette={palette}
            onPress={() => void handleSubmit()}
          />
        </FormContainer>
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 640,
  },
  emptyBox: {
    gap: 12,
  },
  emptyCopy: {
    fontSize: 13,
    lineHeight: 19,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flexOne: {
    flex: 1,
  },
  field: {
    gap: 6,
  },
  label: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  textarea: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
});
