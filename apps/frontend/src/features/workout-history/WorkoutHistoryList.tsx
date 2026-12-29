import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { WorkoutHistoryItem } from '@/domain/workouts/historyItem';
import { colors } from '@pumped/ui/theme/tokens';
import { EmptyState } from '@pumped/ui/clay/EmptyState';
import { SwipeToDelete } from '@pumped/ui/clay/SwipeToDelete';
import { ClayIcon } from '@pumped/ui/icons/ClayIcon';
import { WorkoutHistoryItemCard } from '@/features/workout-history/workout-history-item';
import { confirmDeleteWorkout } from '@/features/workout-history/confirmDeleteWorkout';

type BaseWorkoutHistoryListProps = {
  workouts: WorkoutHistoryItem[];
  hasSearchQuery: boolean;
  hasPeriodFilter?: boolean;
  onWorkoutPress: (workoutId: string) => void;
};

type DeletableWorkoutHistoryListProps = BaseWorkoutHistoryListProps & {
  deletable: true;
  onWorkoutDelete: (workoutId: string) => void;
};

type ReadOnlyWorkoutHistoryListProps = BaseWorkoutHistoryListProps & {
  deletable?: false;
};

type WorkoutHistoryListProps =
  | DeletableWorkoutHistoryListProps
  | ReadOnlyWorkoutHistoryListProps;

type WorkoutGroup = {
  label: string;
  workouts: WorkoutHistoryItem[];
};

function groupWorkouts(
  workouts: WorkoutHistoryItem[],
  language: string,
): WorkoutGroup[] {
  const groups = new Map<string, WorkoutHistoryItem[]>();

  workouts.forEach(workout => {
    const label = new Date(workout.startedAt).toLocaleDateString(language, {
      month: 'long',
      year: 'numeric',
    });
    const group = groups.get(label) ?? [];
    group.push(workout);
    groups.set(label, group);
  });

  return [...groups].map(([label, groupedWorkouts]) => ({
    label,
    workouts: groupedWorkouts,
  }));
}

export function WorkoutHistoryList({
  workouts,
  hasSearchQuery,
  hasPeriodFilter,
  onWorkoutPress,
  ...deleteProps
}: WorkoutHistoryListProps) {
  const { t, i18n } = useTranslation();
  const groups = groupWorkouts(workouts, i18n.language);

  if (workouts.length === 0) {
    return (
      <EmptyState
        icon={
          <View className="h-12 w-12 items-center justify-center rounded-full bg-surface-sunk">
            <ClayIcon
              name={hasSearchQuery ? 'search' : 'history'}
              size={23}
              color={colors.muted}
            />
          </View>
        }
        title={
          hasSearchQuery
            ? t('history.empty.searchTitle')
            : hasPeriodFilter
            ? t('history.calendar.empty')
            : t('history.empty.noneTitle')
        }
        bodyClassName="max-w-[280px]"
        body={
          hasSearchQuery
            ? t('history.empty.searchBody')
            : hasPeriodFilter
            ? t('history.calendar.hint')
            : t('history.empty.noneBody')
        }
      />
    );
  }

  return (
    <View className="gap-6">
      {groups.map(group => (
        <View key={group.label} className="gap-3">
          <Text className="t-eyebrow px-1">{group.label}</Text>
          {group.workouts.map(workout =>
            deleteProps.deletable ? (
              <SwipeToDelete
                key={workout.id}
                borderRadius={22}
                onDelete={() =>
                  confirmDeleteWorkout(t, workout.name, () =>
                    deleteProps.onWorkoutDelete(workout.id),
                  )
                }
              >
                <WorkoutHistoryItemCard
                  workout={workout}
                  onPress={() => onWorkoutPress(workout.id)}
                />
              </SwipeToDelete>
            ) : (
              <WorkoutHistoryItemCard
                key={workout.id}
                workout={workout}
                onPress={() => onWorkoutPress(workout.id)}
              />
            ),
          )}
        </View>
      ))}
    </View>
  );
}
