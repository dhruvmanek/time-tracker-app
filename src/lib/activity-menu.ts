// Press and hold an activity in the check-in: change how it counts, hide it, or
// (for your own activities) edit or remove it. Uses the iPhone's own action sheet.

import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { ActionSheetIOS, Alert, Platform } from 'react-native';

import { track } from './analytics';
import { analyticsCategory, isCustom } from './categories';
import { refreshActions } from './notifications';
import { hideCategory, removeCustomCategory, setCategoryKind } from './store';
import type { Category, CategoryKind } from './types';

const KINDS: { kind: CategoryKind; label: string }[] = [
  { kind: 'focus', label: 'Focus' },
  { kind: 'neutral', label: 'Other' },
  { kind: 'drain', label: 'Distracted' },
];

/** Keep a few activities in the list, so the check-in never ends up empty. */
const MIN_VISIBLE = 4;

export function openActivityMenu(cat: Category, visibleCount: number) {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  const custom = isCustom(cat.id);
  const canHide = visibleCount > MIN_VISIBLE;

  type Item = { label: string; destructive?: boolean; run: () => void };
  const items: Item[] = KINDS.map(({ kind, label }) => ({
    label: `${kind === cat.kind ? '✓ ' : ''}Counts as ${label}`,
    run: () => {
      if (kind === cat.kind) return;
      setCategoryKind(cat.id, kind);
      track('activity_kind_changed', { category: analyticsCategory(cat.id), kind });
      refreshActions().catch(() => {});
    },
  }));
  if (custom) {
    items.push({ label: 'Edit…', run: () => router.push({ pathname: '/add-activity', params: { id: cat.id } }) });
  }
  if (canHide) {
    items.push({
      label: custom ? 'Remove' : 'Hide from list',
      destructive: true,
      run: () => {
        if (custom) removeCustomCategory(cat.id);
        else hideCategory(cat.id);
        track('activity_hidden', { category: analyticsCategory(cat.id) });
        refreshActions().catch(() => {});
      },
    });
  }

  const title = `${cat.emoji} ${cat.name}`;
  const message = 'Changing how it counts also updates your past days.';

  if (Platform.OS === 'ios') {
    const options = [...items.map((i) => i.label), 'Cancel'];
    const destructive = items.findIndex((i) => i.destructive);
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title,
        message,
        options,
        cancelButtonIndex: options.length - 1,
        destructiveButtonIndex: destructive >= 0 ? destructive : undefined,
      },
      (index) => items[index]?.run(),
    );
  } else {
    Alert.alert(title, message, [
      ...items.map((i) => ({ text: i.label, onPress: i.run, style: i.destructive ? ('destructive' as const) : undefined })),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  }
}
