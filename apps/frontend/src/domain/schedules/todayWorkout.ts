import type { WorkoutTemplate } from '@/types/workout';
// The mutually exclusive states today's header can be in. Precedence (highest
// first): done > skipped > pending — finishing the planned workout wins over a
// stale skip flag for the same day.
export type TodayWorkout =
  | { kind: 'no-schedule' }
  | { kind: 'rest' }
  | {
      kind: 'pending';
      template: WorkoutTemplate;
      workoutName: string;
      source: 'schedule' | 'periodization';
    }
  | { kind: 'done'; workout: { id: string; name: string } }
  | {
      kind: 'skipped';
      template: WorkoutTemplate;
      workoutName: string;
      source: 'schedule' | 'periodization';
    };
