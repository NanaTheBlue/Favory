import type { FavorCategory, FavorRole, Partner } from '@favory/api';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CreateFavorPayload } from '../services/api';
import {
  getCategoryColors,
  PIXEL_FONT,
  type Palette,
} from '../theme/palette';
import { FieldInput, Panel, PixelButton } from './Panel';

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
      <Panel
        title="NEW TICKET"
        subtitle="Link up with a partner first"
        variant="composer"
        tone="rose"
        palette={palette}
      >
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyCopy, { color: palette.textMuted }]}>
            Pair up with your partner via an airmail invite link to start
            trading favor tickets!
          </Text>
          <PixelButton
            label="✉ GO TO PARTNERS"
            bg={palette.lavender}
            fg={palette.accentContrast}
            border={palette.border}
            onPress={onOpenPartnersTab}
          />
        </View>
      </Panel>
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
    <Panel
      title="NEW TICKET"
      subtitle={
        role === 'offer' ? 'Offer a sweet favor' : 'Ask your partner for a favor'
      }
      variant="composer"
      tone={role === 'offer' ? 'mint' : 'rose'}
      palette={palette}
    >
      <View style={styles.stack}>
        <View
          style={[
            styles.roleSwitch,
            { backgroundColor: palette.surfaceInset, borderColor: palette.border },
          ]}
        >
          {(['request', 'offer'] as const).map((item) => {
            const active = role === item;
            return (
              <Pressable
                key={item}
                onPress={() => setRole(item)}
                style={[
                  styles.roleBtn,
                  active && {
                    backgroundColor: item === 'offer' ? palette.mint : palette.rose,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.roleText,
                    { color: active ? palette.accentContrast : palette.textMuted },
                  ]}
                >
                  {item === 'request' ? 'ASK PARTNER' : 'OFFER FAVOR'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: palette.text }]}>Partner</Text>
          <View style={styles.chips}>
            {partners.map((partner) => {
              const selected = partner.id === effectivePartnerId;
              return (
                <Pressable
                  key={partner.id}
                  onPress={() => setSelectedPartnerId(partner.id)}
                  style={[
                    styles.chip,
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
                      styles.chipText,
                      {
                        color: selected ? palette.lavenderDeep : palette.textMuted,
                      },
                    ]}
                  >
                    {partner.displayName}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <FieldInput
          label={role === 'request' ? 'What do you need?' : 'What are you offering?'}
          palette={palette}
          value={title}
          onChangeText={setTitle}
          maxLength={120}
          editable={!submitting}
          placeholder={
            role === 'request'
              ? 'Bring home strawberry boba?'
              : 'Cook cozy dinner tonight!'
          }
        />

        <View style={styles.field}>
          <Text style={[styles.label, { color: palette.text }]}>Category</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((catKey) => {
              const selected = category === catKey;
              const cat = getCategoryColors(catKey, palette);
              return (
                <Pressable
                  key={catKey}
                  disabled={submitting}
                  onPress={() => setCategory(catKey)}
                  style={[
                    styles.chip,
                    {
                      borderColor: selected ? palette.border : palette.borderSoft,
                      backgroundColor: selected ? cat.bg : palette.surfaceInset,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? cat.fg : palette.textMuted },
                    ]}
                  >
                    {cat.emoji} {cat.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <FieldInput
          label="Note (optional)"
          palette={palette}
          value={description}
          onChangeText={setDescription}
          maxLength={1000}
          multiline
          numberOfLines={3}
          editable={!submitting}
          placeholder="Extra details or sweet notes..."
          style={styles.textarea}
        />

        <PixelButton
          disabled={submitting || !title.trim()}
          label={
            submitting
              ? 'PRINTING TICKET...'
              : role === 'request'
                ? 'SEND REQUEST TICKET ♥'
                : 'SEND OFFER TICKET ♥'
          }
          bg={role === 'offer' ? palette.mint : palette.rose}
          fg={palette.accentContrast}
          border={palette.border}
          onPress={() => void handleSubmit()}
        />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 13 },
  emptyBox: { gap: 12 },
  emptyCopy: { textAlign: 'center', fontSize: 14, fontWeight: '600', lineHeight: 20 },
  roleSwitch: { flexDirection: 'row', padding: 4, borderWidth: 2, gap: 6 },
  roleBtn: { flex: 1, minHeight: 40, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  roleText: { fontFamily: PIXEL_FONT, fontSize: 11, fontWeight: '800' },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '800' },
  textarea: { minHeight: 74, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { borderWidth: 2, paddingHorizontal: 10, paddingVertical: 6 },
  chipText: { fontSize: 12, fontWeight: '800' },
});
