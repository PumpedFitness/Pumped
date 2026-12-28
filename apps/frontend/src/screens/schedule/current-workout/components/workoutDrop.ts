import type { BlockChange } from '@/stores/currentWorkoutSupersets';

export const ROW_HEIGHT = 76;
export type Drop = Exclude<BlockChange, { kind: 'split' }> & { line?: number };

// The middle of a row groups, the outer quarters insert between rows.
export function workoutDrop(
  from: number,
  offset: number,
  length: number,
): Drop | null {
  const center = from + 0.5 + offset / ROW_HEIGHT;
  const row = Math.floor(center);
  if (row >= 0 && row < length && Math.abs(center - row - 0.5) < 0.25) {
    return row === from ? null : { kind: 'combine', from, to: row };
  }
  const line = Math.max(0, Math.min(length, Math.round(center)));
  const to = line > from ? line - 1 : line;
  return to === from ? null : { kind: 'move', from, to, line };
}
