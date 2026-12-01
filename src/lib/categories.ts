import type { PropId } from '@/components/tikko';
import { C } from '@/constants/theme';
import { getState } from './store';
import type { AppState, Category } from './types';

export const CATEGORIES: Category[] = [
  { id: 'work', name: 'Deep work', emoji: '💻', color: '#2FB37A', kind: 'focus' },
  { id: 'learn', name: 'Learning', emoji: '📚', color: '#3E9BE0', kind: 'focus' },
  { id: 'exercise', name: 'Exercise', emoji: '🏃', color: '#14B8A6', kind: 'focus' },
  { id: 'mindful', name: 'Meditation & self-care', emoji: '🧘', color: '#C084FC', kind: 'focus' },
  { id: 'chores', name: 'Chores & errands', emoji: '🧺', color: '#A78BFA', kind: 'neutral' },
  { id: 'social', name: 'Friends & family', emoji: '👥', color: '#F59E0B', kind: 'neutral' },
  { id: 'hobbies', name: 'Hobbies & music', emoji: '🎧', color: '#E8A33D', kind: 'neutral' },
  { id: 'meals', name: 'Meals & rest', emoji: '🍽️', color: '#C2A27C', kind: 'neutral' },
  { id: 'sleep', name: 'Sleep & naps', emoji: '😴', color: '#7C8DB5', kind: 'neutral' },
  { id: 'commute', name: 'Commute', emoji: '🚗', color: '#8E9BB0', kind: 'neutral' },
  { id: 'meetings', name: 'Meetings & admin', emoji: '📅', color: '#64748B', kind: 'neutral' },
  { id: 'scroll', name: 'Social media', emoji: '📱', color: '#E2574C', kind: 'drain' },
  { id: 'tv', name: 'TV & games', emoji: '🎮', color: '#F472B6', kind: 'drain' },
  { id: 'procrastinate', name: 'Procrastinating', emoji: '🌀', color: '#B4533E', kind: 'drain' },
];

export const UNKNOWN: Category = {
  id: 'unknown',
  name: 'Unknown',
  emoji: '❔',
  color: C.faint,
  kind: 'neutral',
};

const byId = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: string): Category {
  const state = getState();
  const builtIn = byId.get(id);
  if (builtIn) {
    // The user may count a built-in activity differently (press and hold in the check-in).
    const kind = state.kindOverrides?.[id];
    return kind && kind !== builtIn.kind ? { ...builtIn, kind } : builtIn;
  }
  return state.customCategories?.find((c) => c.id === id) ?? UNKNOWN;
}

/** An activity name inside a sentence: "TV & games" → "TV & games", "Social media" → "social media". */
export function lowerName(name: string): string {
  return name
    .split(' ')
    .map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase()))
    .join(' ');
}

export const isCustom = (id: string) => id.startsWith('custom-');

/** Built-in activities (minus hidden ones, with the user's counting) plus the user's own (not removed ones), for pickers and buttons. */
export function activeCategories(state: AppState = getState()): Category[] {
  const hidden = new Set(state.hiddenCategories ?? []);
  return [
    ...CATEGORIES.filter((c) => !hidden.has(c.id)).map((c) => getCategory(c.id)),
    ...(state.customCategories ?? []).filter((c) => !c.archived),
  ];
}

/** What analytics may see: the user's own activity names never leave the phone. */
export function analyticsCategory(id: string): string {
  return isCustom(id) ? 'custom' : id;
}

/** The optional follow-up question after logging. Your own activities get a general one. */
export function detailQuestion(id: string): string | undefined {
  return DETAIL_PROMPTS[id]?.question ?? (isCustom(id) ? 'Anything to note?' : undefined);
}

/** Emojis offered when adding your own activity. Any other emoji can be typed in. */
export const EMOJI_CHOICES = [
  '🎸', '🏋️', '✍️', '🎨', '🧑‍🍳', '🐶', '🌿', '🎹', '🧩', '🛠️', '📷', '🧶',
  '🏊', '🚴', '⚽', '🎤', '💼', '🙏', '👶', '🛍️', '🧹', '🎲', '📝', '⭐',
];

/** Shown as buttons on the check-in notification until the user has some history. */
export const DEFAULT_QUICK_IDS = ['work', 'learn', 'scroll', 'meals'];

/** What Tikko holds while you're doing each activity. */
export const CATEGORY_PROPS: Record<string, PropId> = {
  work: 'laptop',
  learn: 'book',
  exercise: 'dumbbell',
  mindful: 'lotus',
  hobbies: 'music',
  sleep: 'sleep',
  chores: 'basket',
  social: 'heart',
  meals: 'mug',
  commute: 'wheel',
  meetings: 'clipboard',
  scroll: 'phone',
  tv: 'gamepad',
  procrastinate: 'swirl',
};

/** The optional one-tap follow-up shown after logging each activity. */
export const DETAIL_PROMPTS: Record<string, { question: string }> = {
  work: { question: 'What were you working on?' },
  learn: { question: 'How were you learning?' },
  exercise: { question: 'What kind?' },
  mindful: { question: 'What did you do?' },
  hobbies: { question: 'What was it?' },
  sleep: { question: 'Nap or night’s sleep?' },
  chores: { question: 'What was it?' },
  social: { question: 'Who with?' },
  meals: { question: 'What was it?' },
  commute: { question: 'How did you travel?' },
  meetings: { question: 'What kind?' },
  scroll: { question: 'Which app?' },
  tv: { question: 'What was it?' },
  procrastinate: { question: 'What pulled you away?' },
};
