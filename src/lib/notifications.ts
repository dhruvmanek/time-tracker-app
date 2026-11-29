// Hourly check-in notifications.
//
// Each check-in is a repeating daily notification (e.g. every day at 3 PM asking
// about 2–3 PM). Long-pressing it shows buttons for your most-used categories,
// so you can log without typing. Tapping the notification itself opens the
// check-in screen.
//
// The buttons are picked per time slot from what the person usually does then, and
// they log quietly in the background: the app doesn't open, so you stay where you were.

import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { AppState, Linking, Platform } from 'react-native';

import { DEFAULT_QUICK_IDS, getCategory } from './categories';
import { track } from './analytics';
import { recordLog, type RewardParams } from './log';
import { getState, markResponseHandled, ready } from './store';
import { checkInHours, slotCategoryIds } from './stats';
import { dateKey, formatHour } from './time';

const CATEGORY_ID = 'checkin';
const TRIAL_REMINDER_ID = 'trial-reminder';
const ACTION_PREFIX = 'log:';
const OTHER_ACTION = 'other';
const supported = Platform.OS !== 'web';

const PROMPTS = [
  'What did you do since {start}?',
  'Quick one: how was {start}–{end}?',
  'Tikko wants to know: where did {start}–{end} go?',
  'Check in! What filled {start}–{end}?',
];

if (supported) {
  // Show the banner even if the app is open.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Whether iOS currently allows Tikko to send notifications. */
export async function notificationsAllowed(): Promise<boolean> {
  if (!supported) return true;
  return (await Notifications.getPermissionsAsync()).granted;
}

/**
 * Turn check-ins on: ask iOS if we haven't yet; if the user said no before,
 * iOS won't ask again, so open Tikko's page in the iPhone Settings app instead.
 */
export async function enableCheckIns(): Promise<boolean> {
  if (!supported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (current.canAskAgain) return (await Notifications.requestPermissionsAsync()).granted;
  await Linking.openSettings();
  return false;
}

export async function requestPermission(): Promise<boolean> {
  if (!supported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** One notification category per check-in slot, so each hour can have its own buttons. */
const slotCategory = (end: number) => `${CATEGORY_ID}-${end % 24}`;

/**
 * Notification buttons for every check-in slot: the 3 activities this person usually
 * logs at that time, plus "Something else", which opens the full check-in screen.
 * iOS reads the buttons when a notification arrives, so refreshing them after each log
 * updates tomorrow's buttons without rescheduling anything.
 */
export async function refreshActions() {
  if (!supported) return;
  const state = getState();
  const { interval } = state.settings;
  await Promise.all(
    checkInHours(state.settings).map((end) =>
      Notifications.setNotificationCategoryAsync(slotCategory(end), [
        ...slotCategoryIds(state, end - interval, end, DEFAULT_QUICK_IDS).map((id) => {
          const c = getCategory(id);
          return {
            identifier: ACTION_PREFIX + id,
            buttonTitle: `${c.emoji} ${c.name}`,
            // Logs in the background: the app doesn't open.
            options: { opensAppToForeground: false },
          };
        }),
        { identifier: OTHER_ACTION, buttonTitle: '✏️ Something else…', options: { opensAppToForeground: true } },
      ]),
    ),
  );
}

/** iOS reports a notification's time in seconds, Android in milliseconds. */
function notificationTime(date: number): Date {
  return new Date(date < 1e12 ? date * 1000 : date);
}

let queue: Promise<void> = Promise.resolve();

/** Cancel and re-create all check-in notifications from current settings. */
export function rescheduleAll(): Promise<void> {
  // Run one at a time so two quick setting changes can't interleave.
  queue = queue.then(doReschedule).catch((e) => console.warn('Scheduling failed', e));
  return queue;
}

async function doReschedule() {
  if (!supported) return;
  // Cancel only the hourly check-ins; keep one-off reminders such as the trial reminder.
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier !== TRIAL_REMINDER_ID)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  const { settings } = getState();
  if (!settings.notificationsOn) return;
  const granted = (await Notifications.getPermissionsAsync()).granted;
  if (!granted) return;

  await refreshActions();
  const hours = checkInHours(settings);
  for (const [i, hour] of hours.entries()) {
    const start = hour - settings.interval;
    const body = PROMPTS[i % PROMPTS.length]
      .replace('{start}', formatHour(start))
      .replace('{end}', formatHour(hour));
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Tikko ⏳',
        body: `${body} Hold to log in one tap.`,
        categoryIdentifier: slotCategory(hour),
        data: { start, end: hour },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        // A day that ends at midnight rings at hour 0 (iOS only accepts 0–23).
        hour: hour % 24,
        minute: 0,
      },
    });
  }

  // "Your week with Tikko", every Sunday at 7:30 PM (iOS weekdays: 1 = Sunday).
  // Check-ins ring on the hour and the recap at :15, so :30 never lands on top of them.
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Tikko ✉️',
      body: 'Your week with Tikko is ready. See your best day and one idea for next week.',
      data: { kind: 'week' },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour: 19, minute: 30 },
  });

  // The evening recap, 15 minutes after the last check-in.
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Tikko ✨',
      body: 'Your day is ready. See where your hours went, and one idea for tomorrow.',
      data: { kind: 'recap' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: settings.dayEnd % 24,
      minute: 15,
    },
  });
}

/** Called when the user taps a notification or one of its buttons. */
async function handleResponse(
  response: Notifications.NotificationResponse,
  onQuickLog: (reward: RewardParams) => void,
) {
  await ready;
  const { notification, actionIdentifier } = response;
  const key = `${notification.request.identifier}@${notification.date}:${actionIdentifier}`;
  if (!markResponseHandled(key)) return;

  const data = notification.request.content.data as { start?: number; end?: number; kind?: string };
  if (data?.kind === 'recap') {
    track('notification_opened', { action: 'recap' });
    router.push('/recap');
    return;
  }
  if (data?.kind === 'week') {
    track('notification_opened', { action: 'week' });
    router.push('/week');
    return;
  }
  if (typeof data?.start !== 'number' || typeof data?.end !== 'number') return;
  // The midnight check-in arrives on the next calendar day but is about the day before.
  const firedAt = notificationTime(notification.date);
  if (firedAt.getHours() < data.start) firedAt.setDate(firedAt.getDate() - 1);
  const date = dateKey(firedAt);

  if (actionIdentifier.startsWith(ACTION_PREFIX)) {
    const categoryId = actionIdentifier.slice(ACTION_PREFIX.length);
    track('notification_opened', { action: 'quick_log' });
    const reward = recordLog(date, data.start, data.end, categoryId, undefined, 'notification');
    refreshActions().catch(() => {});
    // Logged from the lock screen or another app: stay there. Only if Tikko is already
    // open on screen do we show the "Hour logged" screen.
    if (AppState.currentState === 'active') onQuickLog(reward);
  } else {
    track('notification_opened', { action: actionIdentifier === OTHER_ACTION ? 'something_else' : 'open' });
    router.push({
      pathname: '/check-in',
      params: { date, start: String(data.start), end: String(data.end) },
    });
  }
}

/** Start listening for notification taps. Returns a cleanup function. */
export function listenForResponses(onQuickLog: (reward: RewardParams) => void) {
  if (!supported) return () => {};
  // The tap that launched the app (if it was closed).
  const last = Notifications.getLastNotificationResponse();
  if (last) handleResponse(last, onQuickLog);
  const sub = Notifications.addNotificationResponseReceivedListener((r) =>
    handleResponse(r, onQuickLog),
  );
  return () => sub.remove();
}

/** "Your trial ends tomorrow": promised on the paywall, sent one day before the trial ends. */
export async function scheduleTrialReminder(trialDays: number) {
  if (!supported || trialDays < 2) return;
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  await Notifications.cancelScheduledNotificationAsync(TRIAL_REMINDER_ID).catch(() => {});
  await Notifications.scheduleNotificationAsync({
    identifier: TRIAL_REMINDER_ID,
    content: {
      title: 'Tikko ⏳',
      body: 'Your free trial ends tomorrow. You can cancel anytime in Settings → Apple ID → Subscriptions.',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: (trialDays - 1) * 24 * 60 * 60,
    },
  });
}
