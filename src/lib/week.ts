// "Your week with Tikko": a short, warm note every Sunday evening, written from
// the last 7 days of check-ins. Text uses **double stars** for bold words.

import { getCategory, lowerName } from './categories';
import { summarize, type DaySummary } from './stats';
import { addDays, dateKey, formatRange } from './time';
import type { AppState } from './types';

export type WeekNote = {
  from: Date;
  to: Date;
  name?: string;
  days: { date: Date; summary: DaySummary }[];
  week: DaySummary;
  focusHours: number;
  /** Focus hours compared with the week before (null when that week has too little data). */
  focusChange: number | null;
  focusPct: number | null;
  bestDay: { date: Date; pct: number } | null;
  paragraphs: string[];
  idea: string;
};

type Part = { label: string; start: number; end: number };

const IDEAS: Record<string, string> = {
  scroll: 'move your most-used social app off your home screen.',
  tv: 'put the remote in a drawer after dinner.',
  procrastinate: 'start each morning with the smallest task on your list.',
};

const weekday = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long' });

export function buildWeek(state: AppState, end = new Date()): WeekNote {
  const { dayStart, dayEnd } = state.settings;
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(end, i - 6);
    return { date, log: state.logs[dateKey(date)], summary: summarize([state.logs[dateKey(date)]]) };
  });
  const prevDays = Array.from({ length: 7 }, (_, i) => state.logs[dateKey(addDays(end, i - 13))]);
  const week = summarize(days.map((d) => d.log));
  const prev = summarize(prevDays);
  const focusChange = prev.logged >= 10 ? week.focus - prev.focus : null;
  const focusPct = week.logged > 0 ? Math.round((week.focus / week.logged) * 100) : null;

  let bestDay: WeekNote['bestDay'] = null;
  for (const d of days) {
    if (d.summary.logged < 4) continue;
    const pct = Math.round((d.summary.focus / d.summary.logged) * 100);
    if (!bestDay || pct > bestDay.pct) bestDay = { date: d.date, pct };
  }

  const name = state.profile.name?.trim() || undefined;
  const paragraphs: string[] = [];

  if (week.logged < 10) {
    paragraphs.push(
      `You logged **${week.logged} hour${week.logged === 1 ? '' : 's'}** this week. That’s a start! The more hours you log, the more Tikko can spot your patterns.`,
    );
  } else {
    let line = `This week you focused for **${week.focus} hour${week.focus === 1 ? '' : 's'}**`;
    if (focusChange !== null && focusChange > 0) line += `, ${focusChange} more than last week. 🎉`;
    else if (focusChange !== null && focusChange < 0) line += `, ${-focusChange} fewer than last week. That’s okay, every week is different.`;
    else line += '.';
    if (bestDay) line += ` Your best day was **${weekday(bestDay.date)}** (${bestDay.pct}% focus).`;
    paragraphs.push(line);

    // Strongest and weakest part of the day.
    const parts: Part[] = [
      { label: 'Mornings', start: dayStart, end: Math.max(dayStart + 1, 12) },
      { label: 'Afternoons', start: 12, end: 17 },
      { label: 'Evenings', start: 17, end: dayEnd },
    ].filter((p) => p.end - p.start >= 2 && p.start >= dayStart && p.end <= dayEnd);
    const partStats = parts.map((p) => {
      let focused = 0;
      let slipped = 0;
      const sinks = new Map<string, number>();
      for (const d of days) {
        let f = 0;
        let dr = 0;
        let n = 0;
        for (let h = p.start; h < p.end; h++) {
          const log = d.log?.[h];
          if (!log) continue;
          n++;
          const kind = getCategory(log.categoryId).kind;
          if (kind === 'focus') f++;
          if (kind === 'drain') {
            dr++;
            sinks.set(log.categoryId, (sinks.get(log.categoryId) ?? 0) + 1);
          }
        }
        if (n >= 2 && f >= n / 2) focused++;
        if (n >= 2 && dr >= n / 2) slipped++;
      }
      const sink = [...sinks.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      return { ...p, focused, slipped, sink };
    });
    const strong = [...partStats].sort((a, b) => b.focused - a.focused)[0];
    const weak = [...partStats].sort((a, b) => b.slipped - a.slipped)[0];
    const bits: string[] = [];
    if (strong && strong.focused >= 3) {
      bits.push(`${strong.label} are your superpower: ${formatRange(strong.start, strong.end)} was focused on ${strong.focused} of 7 days.`);
    }
    if (weak && weak.slipped >= 3 && weak.sink) {
      bits.push(`${weak.label} slipped to ${lowerName(getCategory(weak.sink).name)} on ${weak.slipped} days.`);
    }
    if (bits.length) paragraphs.push(bits.join(' '));
  }

  const topSink = week.byCategory.find(({ id }) => getCategory(id).kind === 'drain');
  const idea =
    (topSink && IDEAS[topSink.id]) ??
    (topSink ? `pick one evening without ${lowerName(getCategory(topSink.id).name)} and see how it feels.` : null) ??
    'block your best hour on Monday and protect it.';

  return {
    from: days[0].date,
    to: end,
    name,
    days: days.map(({ date, summary }) => ({ date, summary })),
    week,
    focusHours: week.focus,
    focusChange,
    focusPct,
    bestDay,
    paragraphs,
    idea,
  };
}
