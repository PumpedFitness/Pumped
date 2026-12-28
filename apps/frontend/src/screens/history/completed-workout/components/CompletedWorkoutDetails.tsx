import { WorkoutMuscleVolume } from './WorkoutMuscleVolume';
import { ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { WeightUnit } from '@/data/local/schema/userProfile';
import { useExerciseOptions } from '@/hooks/useExerciseOptions';
import type { WorkoutHistoryItem } from '@/hooks/useWorkoutHistory';
import { formatVolume } from '@/components/exercise/CompletedExerciseHistorySection';
import { formatElapsedClock } from '@/screens/schedule/current-workout/components/sessionTime';
import { useSetTypeLibrary } from '@/hooks/useSetTypeLibrary';
import { CompletedWorkoutExercises } from './CompletedWorkoutExercises';
import { CompletedWorkoutHeartRate } from './CompletedWorkoutHeartRate';
import { previousSetsForExercise } from './completedWorkoutModel';
import { ClayIcon, type IconName } from '@pumped/ui/icons/ClayIcon';
import { colors } from '@pumped/ui/theme/tokens';

type CompletedWorkoutDetailsProps = {
  workout: WorkoutHistoryItem | null;
  allWorkouts: WorkoutHistoryItem[];
  weightUnit: WeightUnit;
};

type WorkoutStatProps = { icon: IconName; value: string; label: string };

function WorkoutStat({ icon, value, label }: WorkoutStatProps) {
  return (
    <View
      accessible
      accessibilityLabel={label + ' ' + value}
      className="flex-row items-center gap-1"
    >
      <ClayIcon name={icon} size={16} color={colors.accent} />
      <Text className="text-[16px] font-bold tabular-nums text-accent">
        {value}
      </Text>
    </View>
  );
}

export function CompletedWorkoutDetails({
  workout,
  allWorkouts,
  weightUnit,
}: CompletedWorkoutDetailsProps) {
  const { t } = useTranslation();
  const exerciseOptions = useExerciseOptions();
  const { options: setTypeOptions, byId: setTypesById } = useSetTypeLibrary();

  if (!workout) {
    return (
      <View className="flex-1 items-center justify-center gap-3 px-8">
        <ClayIcon name="history" size={28} color={colors.muted} />
        <Text className="t-heading text-center">
          {t('completedWorkout.notFoundTitle')}
        </Text>
        <Text className="t-caption text-center">
          {t('completedWorkout.notFoundBody')}
        </Text>
      </View>
    );
  }

  const exerciseById = new Map(
    exerciseOptions.map(exercise => [exercise.id, exercise] as const),
  );
  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="gap-3 px-4 pb-8 pt-3"
      showsVerticalScrollIndicator={false}
    >
      <View className="flex-row flex-wrap items-center justify-between gap-2 px-1">
        <WorkoutStat
          icon="clock"
          label={t('completedWorkout.stats.duration')}
          value={formatElapsedClock(
            (workout.endedAt ?? workout.startedAt) - workout.startedAt,
          )}
        />
        <WorkoutStat
          icon="check"
          label={t('completedWorkout.stats.sets')}
          value={t('common.set', { count: workout.sets.length })}
        />
        <WorkoutStat
          icon="dumbbell"
          label={t('completedWorkout.stats.volume')}
          value={formatVolume(workout.totalVolumeKg, weightUnit)}
        />
      </View>
      <View className="mb-1 flex-row gap-0.5 px-1">
        {workout.sets.map(set => (
          <View key={set.id} className="h-1 flex-1 rounded-full bg-sage" />
        ))}
      </View>
      <WorkoutMuscleVolume
        sets={workout.sets}
        exerciseById={exerciseById}
        weightUnit={weightUnit}
      />
      {workout.notes ? (
        <View className="gap-1 rounded-xl bg-surface-card/60 px-3 py-2">
          <Text className="t-eyebrow">{t('completedWorkout.notes')}</Text>
          <Text className="t-body">{workout.notes}</Text>
        </View>
      ) : null}
      <CompletedWorkoutExercises
        workout={workout}
        exerciseById={exerciseById}
        setTypeOptions={setTypeOptions}
        setTypesById={setTypesById}
        weightUnit={weightUnit}
        previousSetsFor={exercise =>
          previousSetsForExercise(
            exercise.exerciseId,
            exercise.exercisePosition,
            workout.startedAt,
            allWorkouts,
          )
        }
      />
      <CompletedWorkoutHeartRate
        workout={workout}
        exerciseById={exerciseById}
      />
    </ScrollView>
  );
}
