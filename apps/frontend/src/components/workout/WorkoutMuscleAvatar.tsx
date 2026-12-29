import { useMemo, type ComponentProps } from 'react';
import {
  MuscleMapThumbnail,
  muscleMapHighlights,
} from '@/components/body/MuscleMapThumbnail';
import { useExerciseOptions } from '@/hooks/exercises/useExerciseOptions';
import { WorkoutAvatar } from './WorkoutAvatar';

export type WorkoutMuscleVolumeEntry = { exerciseId: string; sets: number };

type WorkoutMuscleAvatarProps = ComponentProps<typeof WorkoutAvatar> & {
  volume: readonly WorkoutMuscleVolumeEntry[];
};

function useWorkoutMuscleHighlights(
  volume: readonly WorkoutMuscleVolumeEntry[],
) {
  const exercises = useExerciseOptions();
  const groups = useMemo(
    () =>
      new Map(
        exercises.map(exercise => [exercise.id, exercise.muscleGroupIds]),
      ),
    [exercises],
  );
  return muscleMapHighlights(
    volume.map(({ exerciseId, sets }) => ({
      muscleGroupIds: groups.get(exerciseId) ?? [],
      sets,
    })),
  );
}

export function WorkoutMuscleAvatar({
  volume,
  ...appearance
}: WorkoutMuscleAvatarProps) {
  if (appearance.picture || appearance.icon)
    return <WorkoutAvatar {...appearance} />;
  return <GeneratedWorkoutAvatar {...appearance} volume={volume} />;
}

function GeneratedWorkoutAvatar({
  volume,
  ...appearance
}: WorkoutMuscleAvatarProps) {
  const highlights = useWorkoutMuscleHighlights(volume);
  return <WorkoutAvatar {...appearance} highlights={highlights} />;
}

type WorkoutMuscleThumbnailProps = Pick<
  WorkoutMuscleAvatarProps,
  'size' | 'volume'
>;

export function WorkoutMuscleThumbnail({
  size,
  volume,
}: WorkoutMuscleThumbnailProps) {
  const highlights = useWorkoutMuscleHighlights(volume);
  return <MuscleMapThumbnail size={size} highlights={highlights} />;
}
