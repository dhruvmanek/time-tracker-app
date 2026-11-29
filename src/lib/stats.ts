// The numbers behind Home, Insights and the recap, plus Tikko's mood rules.
// Streaks reward logging honestly; what you did only changes Tikko's mood.

import { activeCategories, getCategory } from './categories';
import { addDays, dateKey } from './time';

import type { AppState, DayLog, Mood, Settings } from './types';

/** A day counts toward your streak once you log at least this many hours. */
export const STREAK_MIN_HOURS = 4;

export type DaySummary = {
  logged: number;
  focus: number;
  neutral: number;
  drain: number;
  byCategory: { id: string; hours: number }[];
  /** Share of active hours that were focus, 0–1. null if nothing focus/drain logged. */
  focusRatio: number | null;
};

export function summarize(days: (DayLog | undefined)[]): DaySummary {
  const counts = new Map<string, number>();
  let focus = 0;
  let neutral = 0;
  let drain = 0;
  for (const day of days) {
    if (!day) continue;
    for (const log of Object.values(day)) {
      counts.set(log.categoryId, (counts.get(log.categoryId) ?? 0) + 1);
      const kind = getCategory(log.categoryId).kind;
      if (kind === 'focus') focus++;
      else if (kind === 'drain') drain++;
      else neutral++;
    }
  }
  const byCategory = [...counts.entries()]
    .map(([id, hours]) => ({ id, hours }))
    .sort((a, b) => b.hours - a.hours);
  return {
    logged: focus + neutral + drain,
    focus,
    neutral,
    drain,
    byCategory,
    focusRatio: focus + drain === 0 ? null : focus / (focus + drain),
  };
}

export function streak(state: AppState, today = new Date()): number {
  const qualifies = (d: Date) =>
    Object.keys(state.logs[dateKey(d)] ?? {}).length >= STREAK_MIN_HOURS;
  // Today doesn't break the streak until it's over.
  let cursor = qualifies(today) ? today : addDays(today, -1);
  let count = 0;
  while (qualifies(cursor)) {
    count++;
    cursor = addDays(cursor, -1);
  }
  return count;
}

/**
 * Tikko's energy for a day, 0–100. Starts at 80 each morning.
 * Focus hours charge it (+6), drain hours run it down (−12), neutral hours do nothing.
 * Energy is only about how the day went; streaks (for logging honestly) are separate.
 */
const ENERGY_START = 80;
export function energyFor(summary: DaySummary): number {
  const e = ENERGY_START + summary.focus * 6 - summary.drain * 12;
  return Math.max(0, Math.min(100, e));
}

export function moodForEnergy(energy: number): Mood {
  if (energy >= 85) return 'radiant';
  if (energy >= 60) return 'happy';
  if (energy >= 40) return 'meh';
  return 'drained';
}

/** Hours on the clock when check-ins happen, e.g. [9, 10, ..., 23]. */
export function checkInHours(settings: Settings): number[] {
  const hours: number[] = [];
  for (let h = settings.dayStart + settings.interval; h <= settings.dayEnd; h += settings.interval) {
    hours.push(h);
  }
  return hours;
}

/**
 * The block the next check-in should cover: from the earliest unlogged hour
 * (within today's window) up to the current hour.
 */
export function pendingRange(
  state: AppState,
  now = new Date(),
): { start: number; end: number } | null {
  const { dayStart, dayEnd } = state.settings;
  const end = Math.min(now.getHours(), dayEnd);
  const day = state.logs[dateKey(now)] ?? {};
  // Walk back from the last finished hour through the unlogged stretch (max 4h).
  let start = end;
  while (start - 1 >= dayStart && !day[start - 1] && end - start < 4) start--;
  if (start === end) return null;
  return { start, end };
}

/** The 4 most-used categories over the last two weeks, for notification buttons. */
export function topCategoryIds(state: AppState, fallback: string[], today = new Date()): string[] {
  const counts = new Map<string, number>();
  for (let i = 0; i < 14; i++) {
    const day = state.logs[dateKey(addDays(today, -i))];
    if (!day) continue;
    for (const log of Object.values(day)) {
      counts.set(log.categoryId, (counts.get(log.categoryId) ?? 0) + 1);
    }
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const valid = new Set(activeCategories(state).map((c) => c.id));
  // Before there's history, put the user's biggest time sink (from onboarding) near the top.
  const sink = state.profile?.sinks?.[0];
  const result = [...ranked, ...(sink ? [fallback[0], sink] : []), ...fallback].filter((id, i, arr) => valid.has(id) && arr.indexOf(id) === i);
  return result.slice(0, 4);
}

/**
 * Notification buttons for one check-in slot (e.g. 2–3 PM): what this person usually
 * logs at that time of day, recent days counting more, topped up with their overall
 * favourites. So someone who exercises at 2 PM every day sees "Exercise" at 3 PM.
 */
export function slotCategoryIds(
  state: AppState,
  start: number,
  end: number,
  fallback: string[],
  today = new Date(),
): string[] {
  const score = new Map<string, number>();
  for (let i = 0; i < 21; i++) {
    const day = state.logs[dateKey(addDays(today, -i))];
    if (!day) continue;
    const weight = i < 7 ? 3 : i < 14 ? 2 : 1;
    for (let h = start; h < end; h++) {
      const log = day[h];
      if (log) score.set(log.categoryId, (score.get(log.categoryId) ?? 0) + weight);
    }
  }
  const valid = new Set(activeCategories(state).map((c) => c.id));
  const ranked = [...score.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  return [...ranked, ...topCategoryIds(state, fallback, today)]
    .filter((id, i, arr) => valid.has(id) && arr.indexOf(id) === i)
    .slice(0, 3);
}

/** For each hour of the day, the share of logged days where it was a drain hour. */
export function drainByHour(state: AppState, days: number, today = new Date()) {
  const result: { hour: number; drain: number; total: number }[] = [];
  for (let h = 0; h < 24; h++) result.push({ hour: h, drain: 0, total: 0 });
  for (let i = 0; i < days; i++) {
    const day = state.logs[dateKey(addDays(today, -i))];
    if (!day) continue;
    for (const [hour, log] of Object.entries(day)) {
      const slot = result[Number(hour)];
      slot.total++;
      if (getCategory(log.categoryId).kind === 'drain') slot.drain++;
    }
  }
  return result;
}

/** The most common detail for an activity over some days, e.g. "Instagram" with 3 hours. */
export function topDetail(days: (DayLog | undefined)[], categoryId: string): { note: string; hours: number } | null {
  const counts = new Map<string, number>();
  for (const day of days) {
    if (!day) continue;
    for (const log of Object.values(day)) {
      if (log.categoryId === categoryId && log.note) counts.set(log.note, (counts.get(log.note) ?? 0) + 1);
    }
  }
  let best: { note: string; hours: number } | null = null;
  for (const [note, hours] of counts) if (!best || hours > best.hours) best = { note, hours };
  return best;
}
