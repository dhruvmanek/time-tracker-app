// "Share my day" / "Share my week": a preview of the story picture, then the iPhone
// share sheet (Instagram, WhatsApp, Messages…).

import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DayShareCard, WeekShareCard } from '@/components/share-card';
import { Button } from '@/components/ui';
import { C, F, S } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { buildRecap, recapDate } from '@/lib/recap';
import { energyFor, moodForEnergy } from '@/lib/stats';
import { useAppState } from '@/lib/store';
import { buildWeek } from '@/lib/week';

export default function ShareScreen() {
  const params = useLocalSearchParams<{ kind?: string; date?: string }>();
  const kind = params.kind === 'week' ? 'week' : 'day';
  const state = useAppState();
  const insets = useSafeAreaInsets();
  // The space between the title and the buttons, measured, so the card never overlaps them.
  const [space, setSpace] = useState({ w: 0, h: 0 });
  const card = useRef<ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);

  const date = params.date ?? recapDate(state);
  const recap = useMemo(() => buildRecap(state, date), [state, date]);
  const note = useMemo(() => buildWeek(state), [state]);

  // As big as fits in that space, keeping 9:16.
  const cardWidth = Math.floor(Math.min(space.w - 24, (space.h * 9) / 16));
  const [y, m, d] = date.split('-').map(Number);
  const dateLabel = new Date(y, m - 1, d)
    .toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
    .toUpperCase();

  const share = async () => {
    if (busy) return;
    track('share_tapped', { kind });
    if (Platform.OS === 'web') {
      Alert.alert('Sharing works in the iPhone app.');
      return;
    }
    setBusy(true);
    try {
      const uri = await captureRef(card, {
        format: 'png',
        result: 'tmpfile',
        width: 1080,
        height: 1920,
      });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      // Share the picture as an image file (not a link), so Instagram, WhatsApp
      // and Messages receive the image itself.
      const fileUri = uri.startsWith('file://') ? uri : `file://${uri}`;
      await Sharing.shareAsync(fileUri, {
        mimeType: 'image/png',
        UTI: 'public.png',
        dialogTitle: 'Share',
      });
      track('shared', { kind });
    } catch (e) {
      console.warn('Share failed', e);
      Alert.alert('Couldn’t share', 'Something went wrong making the picture. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View
      style={[
        styles.container,
        // A sheet on iPhone starts below the status bar, so it needs no top inset.
        {
          paddingTop: Platform.OS === 'ios' ? S.md : insets.top + S.md,
          paddingBottom: insets.bottom + S.md,
        },
      ]}>
      <Pressable onPress={() => router.back()} style={styles.close} hitSlop={10} accessibilityLabel="Close">
        <Text style={styles.closeText}>✕</Text>
      </Pressable>
      <Text style={styles.title}>{kind === 'week' ? 'Share your week' : 'Share your day'}</Text>
      <View
        style={styles.cardWrap}
        onLayout={(e) =>
          setSpace({
            w: e.nativeEvent.layout.width,
            h: e.nativeEvent.layout.height,
          })
        }>
        {cardWidth > 0 && (
          <View ref={card} collapsable={false} style={styles.shadow}>
            {kind === 'week' ? (
              <WeekShareCard width={cardWidth} note={note} mood={moodForEnergy(energyFor(note.week))} />
            ) : (
              <DayShareCard
                width={cardWidth}
                recap={recap}
                day={state.logs[date] ?? {}}
                dayStart={state.settings.dayStart}
                dayEnd={state.settings.dayEnd}
                dateLabel={dateLabel}
              />
            )}
          </View>
        )}
      </View>
      <Text style={styles.hint}>Only your hours are shown, never your name or the details you typed.</Text>
      <Button label={busy ? 'One moment…' : '📤 Share'} onPress={share} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
    paddingHorizontal: S.md + 2,
    gap: S.sm,
  },
  close: {
    position: 'absolute',
    right: S.md,
    top: S.md,
    zIndex: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 16, color: C.sub, fontFamily: F.bold },
  title: {
    fontFamily: F.display,
    fontSize: 26,
    color: C.ink,
    textAlign: 'center',
    marginTop: S.xl,
  },
  cardWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: S.sm,
  },
  shadow: { borderRadius: 22, overflow: 'hidden' },
  hint: {
    fontFamily: F.medium,
    fontSize: 13,
    color: C.sub,
    textAlign: 'center',
    marginBottom: 4,
  },
});
