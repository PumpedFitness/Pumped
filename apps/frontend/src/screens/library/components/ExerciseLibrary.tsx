import { useMemo } from 'react';
import { exerciseWorkoutCounts } from '@/data/local/workouts/sessions';
import { useTableQuery } from '@/data/local/tableVersions';
import {
  exerciseSearchText,
  filterExercises,
} from '@/components/exercise/exerciseFilter';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  SearchableLibrary,
  type SearchGroupProps,
} from '@/components/layout/SearchableLibrary';
import { ExerciseRowCard } from '@/components/exercise/ExerciseRowCard';
import { useUndoToast } from '@/components/feedback/UndoToast';
import { UsageBadge } from '@/components/feedback/UsageBadge';
import { confirmUsageDelete } from '@/components/feedback/confirmUsageDelete';
import { useRepository } from '@/data/local/useRepository';
import { exercises, performedSets, workoutSessions } from '@/data/local/schema';
import { useExerciseOptions } from '@/hooks/exercises/useExerciseOptions';
import { useLocalFavorites } from '@/hooks/useLocalFavorites';
import { useUsage } from '@/hooks/useUsage';
import type { RootStackParamList } from '@/navigation/AppNavigator';
import type { ExerciseOption } from '@/types/exercise';
import { IndexRowChevron } from '@pumped/ui/clay/IndexRowChevron';
import { LibrarySwipeRow } from './LibrarySwipeRow';

export function ExerciseLibrary(props: SearchGroupProps) {
  const { t } = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const exerciseOptions = useExerciseOptions();
  const counts = useTableQuery(
    [performedSets, workoutSessions],
    exerciseWorkoutCounts,
  );
  const ranked = useMemo(
    () =>
      [...exerciseOptions].sort(
        (a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0),
      ),
    [exerciseOptions, counts],
  );
  const exerciseRepo = useRepository(exercises);
  const { isFavorite, toggleFavorite } = useLocalFavorites();
  const { showUndo } = useUndoToast();
  const usage = useUsage('exercise');

  // Warn when workouts still contain it, then snapshot the row before removing
  // it so an undo can re-insert it verbatim (which also heals those workouts).
  const deleteExercise = (exercise: ExerciseOption) =>
    confirmUsageDelete(
      t,
      {
        kind: 'exercise',
        name: exercise.name,
        usage: usage.get(exercise.id),
      },
      () => {
        const snapshot = exerciseRepo.getById(exercise.id);
        exerciseRepo.deleteById(exercise.id);
        if (snapshot) {
          showUndo({
            message: t('common.deletedNamed', { name: exercise.name }),
            onUndo: () => exerciseRepo.create(snapshot),
          });
        }
      },
    );

  const renderRow = (exercise: ExerciseOption) => {
    return (
      <LibrarySwipeRow
        favorited={isFavorite(exercise.id)}
        onToggleFavorite={() => toggleFavorite(exercise.id)}
        onDelete={() => deleteExercise(exercise)}
        borderRadius={20}
      >
        <ExerciseRowCard
          exercise={exercise}
          compact={!!props.onShowAll}
          metadata={
            props.onShowAll
              ? exercise.typeName ?? undefined
              : [...exercise.muscleGroupNames, exercise.typeName]
                  .filter(Boolean)
                  .join(' · ')
          }
          badge={
            <UsageBadge
              usage={usage.get(exercise.id)}
              kind="exercise"
              compact
            />
          }
          pressedClassName="active:bg-surface-sunk"
          trailing={<IndexRowChevron />}
          onPress={() =>
            navigation.navigate('EditExercise', { exerciseId: exercise.id })
          }
        />
      </LibrarySwipeRow>
    );
  };

  return (
    <SearchableLibrary
      {...props}
      items={ranked}
      getMuscles={item => item.muscleGroupNames}
      keyExtractor={exercise => exercise.id}
      getSearchText={exerciseSearchText}
      searchItems={filterExercises}
      renderItem={renderRow}
      namespace="library"
      itemGap={10}
      createTestID="create_exercise"
      onCreate={() => navigation.navigate('CreateExercise')}
    />
  );
}
