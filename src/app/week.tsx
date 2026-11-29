// "Your week with Tikko": the Sunday note, written from the last 7 days.

import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Tikko } from '@/components/tikko';
import { Button } from '@/components/ui';
import { C, F, R, S, sticker } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { energyFor, moodForEnergy } from '@/lib/stats';
import { useAppState } from '@/lib/store';
import { buildWeek } from '@/lib/week';

export default function WeekScreen() {
  const state = useAppState();
  const insets = useSafeAreaInsets();
  const note = useMemo(() => buildWeek(state), [state]);
  const mood = moodForEnergy(energyFor(note.week));

  useEffect(() => {
    track('week_viewed', { logged: note.week.logged });
    // Only once per screen open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();

  return (
    <ScrollView
      style={{ backgroundColor: C.bg }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + S.sm, paddingBottom: insets.bottom + S.lg }]}
      showsVerticalScrollIndicator={false}>
      <Pressable onPress={() => router.back()} style={styles.close} hitSlop={10} accessibilityLabel="Close">
        <Text style={styles.closeText}>✕</Text>
      </Pressable>
      <Text style={styles.date}>
        {fmt(note.from)} – {fmt(note.to)}
      </Text>
      <Text style={styles.title}>{note.name ? `Your week, ${note.name}` : 'Your week with Tikko'}</Text>
      <View style={{ alignItems: 'center' }}>
        <Tikko mood={mood} prop="clipboard" size={150} />
      </View>

      <Animated.View entering={FadeInDown.delay(100)} style={styles.card}>
        <Text style={styles.body}>{note.name ? `Dear ${note.name},` : 'Hi there,'}</Text>
        {note.paragraphs.map((p) => (
          <Rich key={p} text={p} />
        ))}
        <Rich text={`**One idea for next week:** ${note.idea}`} />
        <Text style={[styles.body, { color: C.sub }]}>Tick tock, Tikko ⏰</Text>
      </Animated.View>

      {note.week.logged > 0 && (
        <Button
          variant="light"
          label="📤 Share my week"
          onPress={() => router.push({ pathname: '/share', params: { kind: 'week' } })}
        />
      )}
      <Button label="Thanks, Tikko" onPress={() => router.dismissTo('/')} />
    </ScrollView>
  );
}

/** Text with **bold** parts. */
function Rich({ text }: { text: string }) {
  return (
    <Text style={styles.body}>
      {text.split('**').map((part, i) =>
        i % 2 ? (
          <Text key={i} style={{ fontFamily: F.bold }}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: S.md + 2, gap: 12 },
  close: {
    alignSelf: 'flex-end',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 16, color: C.sub, fontFamily: F.bold },
  date: { fontFamily: F.bold, fontSize: 13, letterSpacing: 1, color: C.sub, textAlign: 'center' },
  title: { fontFamily: F.display, fontSize: 30, color: C.ink, textAlign: 'center' },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: S.md + 2, gap: 14, ...sticker },
  body: { fontFamily: F.medium, fontSize: 16, lineHeight: 24, color: C.ink },
});
