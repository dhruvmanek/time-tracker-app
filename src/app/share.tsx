// "Share my day" / "Share my week": a preview of the story picture, then the iPhone
// share sheet (Instagram, WhatsApp, Messages…).

import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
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

  // The picture as "data:image/png;base64,…". React Native's share sheet turns this into
  // real image data, so iOS offers "Save Image" and WhatsApp, Instagram and Messages get a
  // photo. (A file link is shared as a document: "Save to Files", and some apps refuse it.)
  const capture = () => captureRef(card, { format: 'png', result: 'data-uri', width: 1080, height: 1920 });

  // Make the picture a moment after the card is on screen (images loaded, layout settled),
  // so tapping Share is instant and never catches a half-drawn card.
  const ready = useRef<string | null>(null);
  useEffect(() => {
    if (Platform.OS === 'web' || cardWidth <= 0) return;
    ready.current = null;
    const t = setTimeout(() => {
      capture()
        .then((uri) => (ready.current = uri))
        .catch(() => {});
    }, 700);
    return () => clearTimeout(t);
  }, [cardWidth, kind, date]);

  const share = async () => {
    if (busy) return;
    track('share_tapped', { kind });
    if (Platform.OS === 'web') {
      Alert.alert('Sharing works in the iPhone app.');
      return;
    }
    setBusy(true);
    let step = 'capture';
    try {
      const image = ready.current ?? (await capture());
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      step = 'share';
      // Don't wait for the share sheet to close: going off to Instagram or WhatsApp can
      // keep it "open" for a long time, and the button must keep working meanwhile.
      Share.share({ url: image })
        .then((result) => {
          // activityType says where it went, e.g. WhatsApp or Save Image (no content is sent).
          if (result.action === Share.sharedAction) track('shared', { kind, target: result.activityType ?? 'unknown' });
        })
        .catch((e) => {
          track('share_failed', { kind, step: 'sheet', error: String(e).slice(0, 120) });
          Alert.alert('Couldn’t share', 'The share sheet didn’t open. Please try again.');
        });
    } catch (e) {
      console.warn('Share failed', e);
      ready.current = null;
      track('share_failed', { kind, step, error: String(e).slice(0, 120) });
      Alert.alert('Couldn’t share', 'Something went wrong making the picture. Please try again.');
    } finally {
      // Give the sheet a moment to slide up before the button can be tapped again.
      setTimeout(() => setBusy(false), 800);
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
