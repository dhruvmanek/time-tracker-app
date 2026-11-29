// Tikko points out one of your own habits on Today, e.g. "Heads up: 9–11 PM is
// usually TV time. Book tonight? 📚". Every pattern needs at least 3 examples,
// so Tikko never guesses from a single day. Lines are kept short enough for the
// two-line speech bubble.

import { getCategory, lowerName } from './categories';
import { summarize } from './stats';
import { addDays, dateKey, formatRange } from './time';
import type { AppState, DayLog } from './types';

export type Pattern = { type: 'heads_up' | 'focus_mornings' | 'best_weekday' | 'drain_down'; text: string };

/** A gentle alternative for each time sink. */
const SWAPS: Record<string, string> = {
  scroll: 'Phone in another room? 📵',
  tv: 'Book tonight? 📚',
  procrastinate: 'Start with one tiny task? ✅',
};

const kindOf = (day: DayLog | undefined, h: number) => {
  const log = day?.[h];
  return log ? getCategory(log.categoryId).kind : null;
};

/** The single most useful pattern to mention right now, or null. */
export function currentPattern(state: AppState, now = new Date()): Pattern | null {
  const name = state.profile.name?.trim();
  const hey = name ? `, ${name}` : '';
  const hour = now.getHours();
  const { dayStart, dayEnd } = state.settings;
  // Past days only: today is still happening.
  const past = (n: number) => Array.from({ length: n }, (_, i) => state.logs[dateKey(addDays(now, -(i + 1)))]);
  const week = past(7);

  // 1. Heads up: a time sink that usually happens in the next two hours.
  for (let h = hour; h <= hour + 2 && h < dayEnd; h++) {
    const counts = new Map<string, number>();
    for (const day of week) {
      const log = day?.[h];
      if (log && getCategory(log.categoryId).kind === 'drain') counts.set(log.categoryId, (counts.get(log.categoryId) ?? 0) + 1);
    }
    const [id, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
    if (!id || n < 3) continue;
    // Stretch the window while the same sink keeps happening.
    let end = h + 1;
    while (end < dayEnd && week.filter((d) => d?.[end]?.categoryId === id).length >= 3) end++;
    const cat = getCategory(id);
    const swap = SWAPS[id] ?? 'Try something else this time?';
    return {
      type: 'heads_up',
      text: `Heads up: ${formatRange(h, end)} is usually ${lowerName(cat.name)}. ${swap}`,
    };
  }

  if (hour < 12) {
    // 2. Focused mornings in a row (2+ focused hours in the first 3 hours of the day).
    let run = 0;
    for (const day of past(14)) {
      const focused = [0, 1, 2].filter((i) => kindOf(day, dayStart + i) === 'focus').length;
      if (focused < 2) break;
      run++;
    }
    if (run >= 3) return { type: 'focus_mornings', text: `${run} focused mornings in a row${hey}. Keep it going? 💪` };

    // 3. Today is usually your best day of the week.
    const byWeekday = new Map<number, number[]>();
    let all: number[] = [];
    past(28).forEach((day, i) => {
      const s = summarize([day]);
      if (s.logged < 4) return;
      const pct = Math.round((s.focus / s.logged) * 100);
      const wd = addDays(now, -(i + 1)).getDay();
      byWeekday.set(wd, [...(byWeekday.get(wd) ?? []), pct]);
      all = [...all, pct];
    });
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const today = byWeekday.get(now.getDay()) ?? [];
    const isBest =
      all.length >= 10 &&
      today.length >= 2 &&
      [...byWeekday.entries()].every(([wd, xs]) => wd === now.getDay() || xs.length < 2 || avg(xs) <= avg(today));
    if (isBest && avg(today) >= avg(all) + 10) {
      const weekday = now.toLocaleDateString('en-US', { weekday: 'long' });
      return { type: 'best_weekday', text: `${weekday}s are your best focus day${hey}. Let’s make it count!` };
    }
  }

  // 4. Less distracted than the week before.
  if (hour < 15) {
    const two = past(14);
    const thisWeek = summarize(two.slice(0, 7)).drain;
    const lastWeek = summarize(two.slice(7)).drain;
    if (lastWeek >= 4 && lastWeek - thisWeek >= 2) {
      return { type: 'drain_down', text: `Your distracted time is down ${lastWeek - thisWeek}h on last week${hey} 👏` };
    }
  }
  return null;
}
