// The story-sized (9:16) pictures people share: "My day with Tikko" and "My week
// with Tikko". Drawn at any width and scaled with `u`, so the preview on screen and
// the saved 1080×1920 picture look the same. No names or typed details are shown.

import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Tikko } from '@/components/tikko';
import { C } from '@/constants/theme';
import { getCategory } from '@/lib/categories';
import type { Recap } from '@/lib/recap';
import type { DayLog, Mood } from '@/lib/types';
import type { WeekNote } from '@/lib/week';
import { formatHour, shortWeekday } from '@/lib/time';

const ICON = require('@/assets/images/icon.png');

const BG: Record<Mood, string> = {
  radiant: '#DDF2EE',
  happy: '#E6F5F3',
  meh: '#FFF3D6',
  drained: '#FDE6E1',
};

function Frame({ width, mood, children }: { width: number; mood: Mood; children: ReactNode }) {
  const u = width / 360;
  return (
    <View
      style={{
        width,
        height: (width * 16) / 9,
        backgroundColor: BG[mood],
        overflow: 'hidden',
        alignItems: 'center',
        paddingHorizontal: 26 * u,
        paddingVertical: 30 * u,
      }}>
      {/* Soft glow behind Tikko. */}
      <View
        style={{
          position: 'absolute',
          width: 250 * u,
          height: 250 * u,
          borderRadius: 125 * u,
          top: 40 * u,
          left: (width - 250 * u) / 2,
          backgroundColor: 'rgba(255,255,255,0.55)',
        }}
      />
      {children}
      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * u }}>
        <Image source={ICON} style={{ width: 26 * u, height: 26 * u, borderRadius: 6 * u }} />
        <Text
          style={{
            fontFamily: 'Inter_600SemiBold',
            fontSize: 13.5 * u,
            color: '#6B7079',
          }}>
          Tracked with Tikko · gettikko.com
        </Text>
      </View>
    </View>
  );
}

const kindColor = (kind: string | null) =>
  kind === 'focus' ? C.focus : kind === 'neutral' ? C.neutral : kind === 'drain' ? C.drain : C.empty;

export function DayShareCard({
  width,
  recap,
  day,
  dayStart,
  dayEnd,
  dateLabel,
}: {
  width: number;
  recap: Recap;
  day: DayLog;
  dayStart: number;
  dayEnd: number;
  dateLabel: string;
}) {
  const u = width / 360;
  const t = text(u);
  const { summary } = recap;
  return (
    <Frame width={width} mood={recap.mood}>
      <Text style={t.cap}>MY DAY WITH TIKKO · {dateLabel}</Text>
      <View style={{ marginTop: 12 * u }}>
        <Tikko
          mood={recap.mood}
          pose={recap.mood === 'radiant' || recap.mood === 'happy' ? 'cheer' : 'idle'}
          size={160 * u}
          still
        />
      </View>
      <Text style={[t.big, { color: recap.mood === 'drained' ? C.drain : C.focus }]}>{recap.focusPct ?? 0}%</Text>
      <Text style={t.sub}>focused today</Text>
      <View style={{ alignSelf: 'stretch', marginTop: 22 * u }}>
        <View style={{ flexDirection: 'row', gap: 3 * u }}>
          {Array.from({ length: dayEnd - dayStart }, (_, i) => {
            const log = day[dayStart + i];
            return (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: 22 * u,
                  borderRadius: 5 * u,
                  backgroundColor: kindColor(log ? getCategory(log.categoryId).kind : null),
                }}
              />
            );
          })}
        </View>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginTop: 6 * u,
          }}>
          <Text style={t.small}>{formatHour(dayStart)}</Text>
          <Text style={t.small}>{formatHour(dayEnd)}</Text>
        </View>
      </View>
      <Legend u={u} focus={summary.focus} neutral={summary.neutral} drain={summary.drain} />
      {recap.best && (
        <View style={[t.card, { marginTop: 18 * u }]}>
          <Text style={t.cardText}>
            🏆 Best stretch: {recap.best.end - recap.best.start} focused hour
            {recap.best.end - recap.best.start === 1 ? '' : 's'} in a row
          </Text>
        </View>
      )}
    </Frame>
  );
}

export function WeekShareCard({ width, note, mood }: { width: number; note: WeekNote; mood: Mood }) {
  const u = width / 360;
  const t = text(u);
  const max = Math.max(1, ...note.days.map((d) => d.summary.logged));
  const range =
    `${note.from.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${note.to.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`.toUpperCase();
  return (
    <Frame width={width} mood={mood}>
      <Text style={t.cap}>MY WEEK WITH TIKKO · {range}</Text>
      <View style={{ marginTop: 12 * u }}>
        <Tikko mood={mood} pose={mood === 'radiant' || mood === 'happy' ? 'cheer' : 'idle'} size={150 * u}
          still />
      </View>
      <Text style={[t.big, { color: C.focus }]}>{note.focusHours}h</Text>
      <Text style={t.sub}>focused this week</Text>
      <View
        style={{
          flexDirection: 'row',
          alignSelf: 'stretch',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          height: 120 * u,
          marginTop: 20 * u,
        }}>
        {note.days.map(({ date, summary: s }) => (
          <View key={date.toISOString()} style={{ alignItems: 'center', gap: 5 * u }}>
            <View
              style={{
                width: 26 * u,
                height: Math.max(4, (s.logged / max) * 96) * u,
                borderRadius: 7 * u,
                overflow: 'hidden',
                backgroundColor: C.empty,
              }}>
              {s.drain > 0 && <View style={{ flex: s.drain, backgroundColor: C.drain }} />}
              {s.neutral > 0 && <View style={{ flex: s.neutral, backgroundColor: C.neutral }} />}
              {s.focus > 0 && <View style={{ flex: s.focus, backgroundColor: C.focus }} />}
            </View>
            <Text style={t.small}>{shortWeekday(date)}</Text>
          </View>
        ))}
      </View>
      <Legend u={u} focus={note.week.focus} neutral={note.week.neutral} drain={note.week.drain} />
      {note.bestDay && (
        <View style={[t.card, { marginTop: 18 * u }]}>
          <Text style={t.cardText}>
            🏆 Best day: {note.bestDay.date.toLocaleDateString('en-US', { weekday: 'long' })} ({note.bestDay.pct}%
            focus)
          </Text>
        </View>
      )}
    </Frame>
  );
}

function Legend({ u, focus, neutral, drain }: { u: number; focus: number; neutral: number; drain: number }) {
  const t = text(u);
  const item = (color: string, label: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 * u }}>
      <View
        style={{
          width: 9 * u,
          height: 9 * u,
          borderRadius: 5 * u,
          backgroundColor: color,
        }}
      />
      <Text style={t.legend}>{label}</Text>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', gap: 14 * u, marginTop: 14 * u }}>
      {item(C.focus, `${focus}h focus`)}
      {item(C.neutral, `${neutral}h other`)}
      {item(C.drain, `${drain}h distracted`)}
    </View>
  );
}

function text(u: number) {
  return StyleSheet.create({
    cap: {
      fontFamily: 'Inter_700Bold',
      fontSize: 11.5 * u,
      letterSpacing: 1 * u,
      color: C.accent,
      textAlign: 'center',
    },
    big: {
      fontFamily: 'Fredoka_600SemiBold',
      fontSize: 76 * u,
      lineHeight: 84 * u,
      marginTop: 4 * u,
    },
    sub: { fontFamily: 'Fredoka_600SemiBold', fontSize: 18 * u, color: C.ink },
    small: {
      fontFamily: 'Inter_500Medium',
      fontSize: 11.5 * u,
      color: '#8A8F98',
    },
    legend: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 13.5 * u,
      color: C.ink,
    },
    card: {
      alignSelf: 'stretch',
      backgroundColor: '#fff',
      borderRadius: 18 * u,
      paddingVertical: 13 * u,
      paddingHorizontal: 14 * u,
      borderWidth: 1,
      borderColor: '#ECEAE6',
    },
    cardText: {
      fontFamily: 'Inter_600SemiBold',
      fontSize: 14.5 * u,
      color: C.ink,
      textAlign: 'center',
    },
  });
}
