import type { IconName } from '@pumped/ui';

/**
 * The quick-action catalog. Entries are metadata only — the press handler is
 * wired per key in `useQuickActions`, which is where navigation and the
 * current workout live. Keeping the registry free of behaviour is what lets
 * the user's selection be a plain array of keys in MMKV.
 */
export const QUICK_ACTION_KEYS = [
  'startWorkout',
  'weighIn',
  'newExercise',
  'trackIllness',
] as const;

export type QuickActionKey = (typeof QUICK_ACTION_KEYS)[number];

export const quickActionRegistry: Record<QuickActionKey, { icon: IconName }> = {
  startWorkout: { icon: 'play' },
  weighIn: { icon: 'scale' },
  newExercise: { icon: 'plus' },
  trackIllness: { icon: 'pulse' },
};

export const DEFAULT_QUICK_ACTIONS: QuickActionKey[] = [...QUICK_ACTION_KEYS];

export function isQuickActionKey(value: unknown): value is QuickActionKey {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(quickActionRegistry, value)
  );
}
