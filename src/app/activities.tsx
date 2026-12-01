// Settings → My activities: the activities you added yourself.

import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Small, Title } from '@/components/ui';
import { C, F, S } from '@/constants/theme';
import { getCategory } from '@/lib/categories';
import { refreshActions } from '@/lib/notifications';
import { showCategory, useAppState } from '@/lib/store';

const KIND_LABEL = { focus: 'Focus', neutral: 'Other', drain: 'Distracted' } as const;
const KIND_COLOR = { focus: C.focus, neutral: C.neutral, drain: C.drain } as const;

export default function ActivitiesScreen() {
  const insets = useSafeAreaInsets();
  const state = useAppState();
  const mine = (state.customCategories ?? []).filter((c) => !c.archived);
  const hidden = (state.hiddenCategories ?? []).map(getCategory);

  return (
    <ScrollView
      style={{ backgroundColor: C.bg }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + S.sm, paddingBottom: insets.bottom + S.lg }]}>
      <Pressable onPress={() => router.back()} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
        <Text style={styles.backText}>‹</Text>
      </Pressable>
      <Title>My activities</Title>
      <Small>Add the things you do that aren’t in Tikko’s list. They show up in check-ins and on the notification buttons.</Small>

      {mine.length > 0 && (
        <Card style={{ paddingVertical: 4 }}>
          {mine.map((c, i) => (
            <Pressable
              key={c.id}
              onPress={() => router.push({ pathname: '/add-activity', params: { id: c.id } })}
              style={({ pressed }) => [styles.row, i < mine.length - 1 && styles.divider, pressed && { opacity: 0.6 }]}>
              <Text style={{ fontSize: 24 }}>{c.emoji}</Text>
              <Text style={styles.name}>{c.name}</Text>
              <View style={[styles.dot, { backgroundColor: KIND_COLOR[c.kind] }]} />
              <Text style={styles.kind}>{KIND_LABEL[c.kind]}</Text>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))}
        </Card>
      )}

      <Button label="＋ Add your own" onPress={() => router.push('/add-activity')} />

      {hidden.length > 0 && (
        <>
          <Small style={{ marginTop: S.sm }}>Hidden activities. Tap one to show it again.</Small>
          <Card style={{ paddingVertical: 4 }}>
            {hidden.map((c, i) => (
              <Pressable
                key={c.id}
                onPress={() => {
                  showCategory(c.id);
                  refreshActions().catch(() => {});
                }}
                style={({ pressed }) => [styles.row, i < hidden.length - 1 && styles.divider, pressed && { opacity: 0.6 }]}>
                <Text style={{ fontSize: 24, opacity: 0.5 }}>{c.emoji}</Text>
                <Text style={[styles.name, { color: C.sub }]}>{c.name}</Text>
                <Text style={styles.show}>Show</Text>
              </Pressable>
            ))}
          </Card>
        </>
      )}
      <Small>Tip: in a check-in, press and hold any activity to change how it counts or hide it.</Small>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: S.md, gap: S.md },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: C.cardAlt },
  backText: { fontSize: 24, color: C.ink, fontFamily: F.bold, marginTop: -3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.faint },
  name: { flex: 1, fontFamily: F.semibold, fontSize: 16, color: C.ink },
  dot: { width: 8, height: 8, borderRadius: 4 },
  kind: { fontFamily: F.medium, fontSize: 13.5, color: C.sub },
  show: { fontFamily: F.semibold, fontSize: 14.5, color: C.accent },
  chevron: { fontFamily: F.medium, fontSize: 22, color: C.faint, marginTop: -2 },
});
