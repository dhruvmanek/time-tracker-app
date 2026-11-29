// Add (or edit) your own activity: a name, an emoji, and how it counts.
// Opened from the check-in screen ("＋ Add your own") and Settings → My activities.

import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmojiInput } from '@/components/emoji-input';
import { Button } from '@/components/ui';
import { C, F, R, S, sticker } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { EMOJI_CHOICES, EMOJI_GROUPS, getCategory } from '@/lib/categories';
import { refreshActions } from '@/lib/notifications';
import { addCustomCategory, removeCustomCategory, updateCustomCategory } from '@/lib/store';
import type { CategoryKind } from '@/lib/types';

const KINDS: { id: CategoryKind; label: string; color: string }[] = [
  { id: 'focus', label: 'Focus', color: C.focus },
  { id: 'neutral', label: 'Other', color: C.neutral },
  { id: 'drain', label: 'Distracted', color: C.drain },
];

export default function AddActivityScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = id ? getCategory(id) : undefined;
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(existing?.name ?? '');
  const [emoji, setEmoji] = useState(existing?.emoji ?? EMOJI_CHOICES[0]);
  // An emoji picked from the keyboard rather than the list.
  const [custom, setCustom] = useState(existing && !EMOJI_CHOICES.includes(existing.emoji) ? existing.emoji : '');
  const [kind, setKind] = useState<CategoryKind>(existing?.kind ?? 'focus');
  const ok = name.trim().length > 0;

  const save = () => {
    if (!ok) return;
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (id) updateCustomCategory(id, { name, emoji, kind });
    else {
      addCustomCategory(name, emoji, kind);
      // Only the type goes to analytics, never the name.
      track('custom_activity_added', { kind });
    }
    refreshActions().catch(() => {});
    router.back();
  };

  const remove = () => {
    if (!id) return;
    const go = () => {
      removeCustomCategory(id);
      refreshActions().catch(() => {});
      router.back();
    };
    if (Platform.OS === 'web') return go();
    Alert.alert(`Remove ${existing?.name}?`, 'Hours you already logged with it stay in your history.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: go },
    ]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: S.lg }]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.grabber} />
        <Text style={styles.title}>{id ? 'Edit activity' : 'New activity'}</Text>

        {/* How it will look in the check-in grid. */}
        <View style={styles.previewRow}>
          <View style={styles.preview}>
            <Text style={{ fontSize: 34 }}>{emoji}</Text>
            <Text style={styles.previewText} numberOfLines={2}>
              {name.trim() || 'Your activity'}
            </Text>
          </View>
        </View>

        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Guitar, Gym, Reading"
          placeholderTextColor={C.sub}
          style={styles.input}
          maxLength={24}
          autoFocus={!id}
          returnKeyType="done"
        />

        <Text style={styles.cap}>HOW SHOULD IT COUNT?</Text>
        <View style={styles.segment}>
          {KINDS.map((k) => (
            <Pressable key={k.id} onPress={() => setKind(k.id)} style={[styles.segItem, kind === k.id && styles.segActive]}>
              <View style={[styles.dot, { backgroundColor: k.color }]} />
              <Text style={styles.segText}>{k.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.hint}>
          {kind === 'focus'
            ? 'Counts towards your focus score and keeps Tikko happy.'
            : kind === 'drain'
              ? 'Counts as distracted time, like scrolling.'
              : 'Neither focus nor distracted, like meals or chores.'}
        </Text>

        <Text style={styles.cap}>TAP AN EMOJI</Text>
        <View style={styles.anyRow}>
          <EmojiInput
            value={custom}
            onChange={(e) => {
              setCustom(e);
              setEmoji(e);
            }}
            style={[styles.anyBox, custom !== '' && emoji === custom && styles.emojiOn]}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.anyTitle}>Any emoji you like</Text>
            <Text style={styles.anySub}>Tap the box to open the emoji keyboard.</Text>
          </View>
        </View>
        {EMOJI_GROUPS.map((g) => (
          <View key={g.label} style={{ gap: 6 }}>
            <Text style={styles.group}>{g.label}</Text>
            <View style={styles.emojis}>
              {g.emojis.map((e) => (
                <EmojiButton key={e} e={e} on={emoji === e} onPress={() => setEmoji(e)} />
              ))}
            </View>
          </View>
        ))}

      </ScrollView>
      {/* Always visible, however far you scroll through the emojis. */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + S.sm }]}>
        <Button label={id ? 'Save' : 'Add activity'} onPress={save} disabled={!ok} />
        {id ? (
          <Pressable onPress={remove} style={{ alignSelf: 'center', padding: S.xs }}>
            <Text style={styles.remove}>Remove activity</Text>
          </Pressable>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

function EmojiButton({ e, on, onPress }: { e: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.emoji, on && styles.emojiOn]} accessibilityLabel={e}>
      <Text style={{ fontSize: 24 }}>{e}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  footer: {
    paddingHorizontal: S.md + 2,
    paddingTop: S.sm,
    gap: 2,
    backgroundColor: C.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.line,
  },
  content: { padding: S.md + 2, gap: 12 },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.faint, marginBottom: S.xs },
  title: { fontFamily: F.display, fontSize: 28, color: C.ink },
  input: {
    backgroundColor: C.card,
    borderRadius: R.md,
    borderWidth: 2,
    borderColor: C.accent,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: F.medium,
    fontSize: 18,
    color: C.ink,
  },
  previewRow: { alignItems: 'center' },
  preview: {
    width: 120,
    borderRadius: R.md,
    backgroundColor: C.card,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 6,
    gap: 4,
    ...sticker,
  },
  previewText: { fontFamily: F.semibold, fontSize: 13, color: C.ink, textAlign: 'center' },
  anyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  anyBox: {
    width: 58,
    height: 58,
    borderRadius: 14,
    backgroundColor: C.card,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: C.accent,
  },
  anyTitle: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  anySub: { fontFamily: F.regular, fontSize: 13, color: C.sub, marginTop: 2 },
  group: { fontFamily: F.semibold, fontSize: 13, color: C.sub },
  cap: { fontFamily: F.bold, fontSize: 12, letterSpacing: 1, color: C.sub, marginTop: S.xs },
  emojis: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  emoji: {
    width: '18%',
    height: 46,
    borderRadius: 12,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.line,
  },
  emojiOn: { borderWidth: 2, borderColor: C.accent, backgroundColor: C.accentSoft },
  segment: { flexDirection: 'row', backgroundColor: C.cardAlt, borderRadius: R.pill, padding: 3 },
  segItem: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: R.pill },
  segActive: { backgroundColor: C.card, ...sticker },
  segText: { fontFamily: F.semibold, fontSize: 14, color: C.ink },
  dot: { width: 9, height: 9, borderRadius: 5 },
  hint: { fontFamily: F.regular, fontSize: 13.5, color: C.sub },
  remove: { fontFamily: F.semibold, fontSize: 15, color: C.drain },
});
