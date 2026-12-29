import { useMemo } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  SearchableLibrary,
  type SearchGroupProps,
} from '@/components/layout/SearchableLibrary';
import { useUndoToast } from '@/components/feedback/UndoToast';
import { useWorkoutTemplates } from '@/hooks/workouts/useWorkoutTemplates';
import { useWorkoutLauncher } from '@/hooks/workouts/useWorkoutLauncher';
import { useLocalFavorites } from '@/hooks/useLocalFavorites';
import { useSchedules } from '@/hooks/schedules/useSchedules';
import { useUsage } from '@/hooks/useUsage';
import type { SaveWorkoutTemplateInput } from '@/types/workoutTemplateInput';
import type { RootStackParamList } from '@/navigation/AppNavigator';
import { openCurrentWorkout } from '@/navigation/openCurrentWorkout';
import type { Schedule, SaveScheduleInput } from '@/types/schedule';
import type { WorkoutTemplate } from '@/types/workout';
import {
  CompactWorkoutTemplateRow,
  WorkoutTemplateCard,
} from './WorkoutTemplateCard';
import { LibrarySwipeRow } from './LibrarySwipeRow';
import { useTemplateLibraryActions } from './useTemplateLibraryActions';

// Flatten a stored template back into the save shape so an undo can re-create
// it (and its exercises + sets) after a cascading delete.
function templateToInput(template: WorkoutTemplate): SaveWorkoutTemplateInput {
  return {
    id: template.id,
    name: template.name,
    description: template.description,
    color: template.color,
    icon: template.icon,
    picture: template.picture,
    // The save re-mints superset row ids and resolves membership through the
    // key, so the stored ids double as keys here.
    supersets: template.supersets,
    exercises: template.exercises.map(exercise => ({
      exerciseId: exercise.exerciseId,
      typeId: exercise.typeId,
      color: exercise.color,
      supersetId: exercise.supersetId,
      goal: exercise.goal,
      notes: exercise.notes,
      sets: exercise.sets.map(set => ({
        setType: set.setType,
        restSeconds: set.restSeconds,
        progressionGoal: set.progressionGoal,
        fieldValues: set.fieldValues,
      })),
    })),
  };
}

// A template's schedule slots cascade away with it, so undo has to re-save the
// schedules that planned it — re-creating the template alone leaves those days
// empty.
function scheduleToInput(schedule: Schedule): SaveScheduleInput {
  return {
    id: schedule.id,
    name: schedule.name,
    recurrenceType: schedule.recurrenceType,
    periodLength: schedule.periodLength,
    anchorDay: schedule.anchorDay,
    isActive: schedule.isActive,
    slots: schedule.slots.map(slot => ({
      dayOffset: slot.dayOffset,
      position: slot.position,
      workoutTemplateId: slot.workoutTemplateId,
    })),
  };
}

export function WorkoutsLibrary(props: SearchGroupProps) {
  const { t } = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { templates, exerciseOptions, deleteTemplate, saveTemplate } =
    useWorkoutTemplates();
  const { currentWorkout, startTemplateWorkout } = useWorkoutLauncher();
  const { isFavorite, toggleFavorite } = useLocalFavorites();
  const { showUndo } = useUndoToast();
  const { schedules, saveSchedule } = useSchedules();
  const usage = useUsage('template');

  // Capture the template and its schedule placements before the cascading
  // delete, and warn first when a schedule (especially the active one) plans it.
  const removeTemplate = (template: WorkoutTemplate) => {
    const snapshot = templateToInput(template);
    const plannedIn = schedules
      .filter(schedule =>
        schedule.slots.some(slot => slot.workoutTemplateId === template.id),
      )
      .map(scheduleToInput);

    deleteTemplate(template.id);
    showUndo({
      message: t('common.deletedNamed', { name: template.name }),
      onUndo: () => {
        saveTemplate(snapshot);
        plannedIn.forEach(schedule => saveSchedule(schedule));
      },
    });
  };

  const exercisesById = useMemo(
    () =>
      new Map(
        exerciseOptions.map(exercise => [exercise.id, exercise] as const),
      ),
    [exerciseOptions],
  );

  const openEdit = (template: WorkoutTemplate) => {
    navigation.navigate('WorkoutTemplateEditor', { templateId: template.id });
  };

  const { popups, openOptions, requestDelete, warnWorkoutInProgress } =
    useTemplateLibraryActions({
      usage,
      currentWorkoutName: currentWorkout?.name ?? null,
      onEdit: openEdit,
      onDelete: removeTemplate,
      onOpenWorkout: () => openCurrentWorkout(navigation),
    });

  const startTemplate = (template: WorkoutTemplate) => {
    if (currentWorkout) {
      warnWorkoutInProgress();
      return;
    }
    try {
      startTemplateWorkout(template.id);
      openCurrentWorkout(navigation);
    } catch (error) {
      Alert.alert(
        t('plan.alerts.startFailedTitle'),
        error instanceof Error ? error.message : t('common.tryAgain'),
      );
    }
  };

  const Row = props.onShowAll ? CompactWorkoutTemplateRow : WorkoutTemplateCard;
  return (
    <>
      <SearchableLibrary
        {...props}
        items={templates}
        keyExtractor={template => template.id}
        getSearchText={template =>
          [
            template.name,
            template.description ?? '',
            ...template.exercises.map(
              exercise => exercisesById.get(exercise.exerciseId)?.name ?? '',
            ),
          ].join(' ')
        }
        renderItem={template => (
          <LibrarySwipeRow
            favorited={isFavorite(template.id)}
            onToggleFavorite={() => toggleFavorite(template.id)}
            onDelete={() => requestDelete(template)}
            borderRadius={props.onShowAll ? 20 : 24}
          >
            <Row
              template={template}
              onEdit={openEdit}
              onStart={startTemplate}
              onOptions={openOptions}
            />
          </LibrarySwipeRow>
        )}
        namespace="plan"
        itemGap={10}
        createTestID="create_workout"
        onCreate={() => navigation.navigate('WorkoutTemplateEditor')}
        getMuscles={template =>
          template.exercises.flatMap(
            ex => exercisesById.get(ex.exerciseId)?.muscleGroupNames ?? [],
          )
        }
      />
      {popups}
    </>
  );
}
