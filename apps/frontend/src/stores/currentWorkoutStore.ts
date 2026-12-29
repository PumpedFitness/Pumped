import {
  createCurrentWorkoutExercise,
  createCurrentWorkoutSet,
  createTemplateSnapshot,
  requireCurrentWorkout,
} from '@/stores/workoutDraft';
// Pure in-memory state machine for the in-progress workout draft.
// All DB reads/writes happen in useCurrentWorkout — never here.

import { randomUUID } from 'expo-crypto';
import { create, type StateCreator } from 'zustand';
import { i18n } from '@/i18n';
import type { WorkoutTemplate } from '@/types/workout';
import type { SetTypeFieldDef } from '@/types/setType';
import { uniqueStrings } from '@/utils/dedupe';
import { reflowSupersetMembers } from '@/domain/workouts/supersets';
import {
  changeWorkoutBlocks,
  type BlockChange,
  addSupersetRound,
  removeSupersetRound,
  roundIndexOfSet,
  settleWorkoutSupersets,
} from './currentWorkoutSupersets';
import {
  isCurrentWorkoutSetValid,
  normalizeCurrentWorkoutExercises,
  updateCurrentWorkoutExercise,
  type CurrentWorkout,
  type UpdateCurrentWorkoutSetInput,
} from '@/domain/workouts/currentWorkoutModel';

type CurrentWorkoutState = {
  restDefaults: ReadonlyMap<string, number | null>;
  currentWorkout: CurrentWorkout | null;
  startEmptyWorkout: (name: string) => void;
  startWorkout: (
    template: WorkoutTemplate,
    workoutTemplateId?: string | null,
  ) => void;
  updateSet: (
    exerciseId: string,
    setId: string,
    values: UpdateCurrentWorkoutSetInput,
  ) => void;
  toggleSetDone: (
    exerciseId: string,
    setId: string,
    fields: SetTypeFieldDef[],
  ) => boolean;
  addSet: (exerciseId: string) => void;
  removeSet: (exerciseId: string, setId: string) => void;
  changeBlocks: (change: BlockChange) => void;
  replaceExercise: (previous: string, next: string) => void;
  updateExercises: (exerciseIds: string[]) => void;
  removeExercise: (exerciseId: string) => void;
  pauseWorkout: () => void;
  resumeWorkout: () => void;
  discardWorkout: () => void;
};

type StoreSet = Parameters<StateCreator<CurrentWorkoutState>>[0];
type StoreGet = Parameters<StateCreator<CurrentWorkoutState>>[1];

function startWorkout(
  setState: StoreSet,
  getState: StoreGet,
  template: WorkoutTemplate | null,
  workoutTemplateId: string | null,
  name: string,
) {
  if (getState().currentWorkout) {
    throw new Error(i18n.t('errors.workoutAlreadyInProgress'));
  }
  const currentWorkout: CurrentWorkout = {
    id: randomUUID(),
    workoutTemplateId,
    name,
    startedAt: Date.now(),
    pausedAt: null,
    pausedMs: 0,
    color: template?.color ?? 'TERRACOTTA',
    icon: template?.icon ?? null,
    picture: template?.picture ?? null,
    exercises: template
      ? createTemplateSnapshot(template, getState().restDefaults)
      : [],
    supersets: template?.supersets ?? [],
  };
  setState({ currentWorkout });
}

function updateWorkoutSet(
  setState: StoreSet,
  getState: StoreGet,
  exerciseId: string,
  setId: string,
  values: UpdateCurrentWorkoutSetInput,
) {
  const workout = requireCurrentWorkout(getState().currentWorkout);
  setState({
    currentWorkout: updateCurrentWorkoutExercise(
      workout,
      exerciseId,
      exercise => ({
        ...exercise,
        sets: exercise.sets.map(set =>
          set.id === setId ? { ...set, ...values } : set,
        ),
      }),
    ),
  });
}

function toggleWorkoutSetDone(
  setState: StoreSet,
  getState: StoreGet,
  exerciseId: string,
  setId: string,
  fields: SetTypeFieldDef[],
): boolean {
  const workout = requireCurrentWorkout(getState().currentWorkout);
  const exercise = workout.exercises.find(item => item.id === exerciseId);
  const workoutSet = exercise?.sets.find(set => set.id === setId);
  if (!workoutSet) {
    return false;
  }
  if (!workoutSet.isDone && !isCurrentWorkoutSetValid(workoutSet, fields)) {
    return false;
  }
  setState({
    currentWorkout: updateCurrentWorkoutExercise(
      workout,
      exerciseId,
      current => ({
        ...current,
        sets: current.sets.map(set =>
          set.id === setId
            ? {
                ...set,
                isDone: !set.isDone,
                performedAt: set.isDone ? null : Date.now(),
              }
            : set,
        ),
      }),
    ),
  });
  return true;
}

function addWorkoutSet(
  setState: StoreSet,
  getState: StoreGet,
  exerciseId: string,
) {
  const workout = requireCurrentWorkout(getState().currentWorkout);
  const exercise = workout.exercises.find(item => item.id === exerciseId);
  // Inside a superset a "set" is a round: every member gains one, or the
  // members fall out of step and the alternation breaks.
  if (exercise?.supersetId) {
    setState({
      currentWorkout: addSupersetRound(
        workout,
        getState().restDefaults.get('NORMAL') ?? null,
        exercise.supersetId,
      ),
    });
    return;
  }
  setState({
    currentWorkout: updateCurrentWorkoutExercise(
      workout,
      exerciseId,
      current => ({
        ...current,
        sets: [
          ...current.sets,
          createCurrentWorkoutSet(
            current.sets.length,
            getState().restDefaults.get('NORMAL') ?? null,
          ),
        ],
      }),
    ),
  });
}

function removeWorkoutSet(
  setState: StoreSet,
  getState: StoreGet,
  exerciseId: string,
  setId: string,
) {
  const workout = requireCurrentWorkout(getState().currentWorkout);
  const exercise = workout.exercises.find(item => item.id === exerciseId);
  if (!exercise?.sets.some(set => set.id === setId)) {
    return;
  }
  if (exercise.supersetId) {
    setState({
      currentWorkout: removeSupersetRound(
        workout,
        exercise.supersetId,
        roundIndexOfSet(exercise, setId),
      ),
    });
    return;
  }
  if (exercise.sets.length === 1) {
    setState({
      currentWorkout: {
        ...workout,
        exercises: normalizeCurrentWorkoutExercises(
          workout.exercises.filter(item => item.id !== exerciseId),
        ),
      },
    });
    return;
  }

  setState({
    currentWorkout: updateCurrentWorkoutExercise(
      workout,
      exerciseId,
      current => ({
        ...current,
        sets: current.sets
          .filter(set => set.id !== setId)
          .map((set, position) => ({ ...set, position })),
      }),
    ),
  });
}

function selectWorkoutExercises(
  setState: StoreSet,
  getState: StoreGet,
  exerciseIds: string[],
) {
  const workout = requireCurrentWorkout(getState().currentWorkout);
  const uniqueExerciseIds = uniqueStrings(exerciseIds);
  const currentByExerciseId = new Map(
    workout.exercises.map(exercise => [exercise.exerciseId, exercise]),
  );
  setState({
    currentWorkout: settleWorkoutSupersets(
      workout,
      // Reflowed first so a member the picker returned out of order rejoins its
      // group instead of being stranded and losing its superset.
      reflowSupersetMembers(
        uniqueExerciseIds.map(
          (exerciseId, position) =>
            currentByExerciseId.get(exerciseId) ??
            createCurrentWorkoutExercise(
              exerciseId,
              position,
              workout.color,
              getState().restDefaults.get('NORMAL') ?? null,
            ),
        ),
      ),
    ),
  });
}

function pauseWorkout(setState: StoreSet, getState: StoreGet) {
  const workout = requireCurrentWorkout(getState().currentWorkout);
  if (workout.pausedAt != null) {
    return;
  }
  setState({ currentWorkout: { ...workout, pausedAt: Date.now() } });
}

function resumeWorkout(setState: StoreSet, getState: StoreGet) {
  const workout = requireCurrentWorkout(getState().currentWorkout);
  if (workout.pausedAt == null) {
    return;
  }
  setState({
    currentWorkout: {
      ...workout,
      pausedMs: workout.pausedMs + (Date.now() - workout.pausedAt),
      pausedAt: null,
    },
  });
}

function removeWorkoutExercise(
  setState: StoreSet,
  getState: StoreGet,
  exerciseId: string,
) {
  const workout = requireCurrentWorkout(getState().currentWorkout);
  setState({
    currentWorkout: settleWorkoutSupersets(
      workout,
      workout.exercises.filter(exercise => exercise.id !== exerciseId),
    ),
  });
}

export const useCurrentWorkoutStore = create<CurrentWorkoutState>(
  (setState, getState) => ({
    restDefaults: new Map(),
    currentWorkout: null,
    startWorkout: (template, id = template.id) =>
      startWorkout(setState, getState, template, id, template.name),
    startEmptyWorkout: name =>
      startWorkout(setState, getState, null, null, name),
    updateSet: (exerciseId, setId, values) =>
      updateWorkoutSet(setState, getState, exerciseId, setId, values),
    toggleSetDone: (exerciseId, setId, fields) =>
      toggleWorkoutSetDone(setState, getState, exerciseId, setId, fields),
    addSet: exerciseId => addWorkoutSet(setState, getState, exerciseId),
    removeSet: (exerciseId, setId) =>
      removeWorkoutSet(setState, getState, exerciseId, setId),
    changeBlocks: change =>
      setState(state => ({
        currentWorkout: changeWorkoutBlocks(
          requireCurrentWorkout(state.currentWorkout),
          change,
          state.restDefaults.get('NORMAL') ?? null,
        ),
      })),
    replaceExercise: (previous, next) => {
      const workout = requireCurrentWorkout(getState().currentWorkout);
      const old = workout.exercises.find(item => item.exerciseId === previous);
      if (
        !old ||
        !next ||
        workout.exercises.some(item => item.exerciseId === next)
      )
        return;
      setState({
        currentWorkout: updateCurrentWorkoutExercise(workout, old.id, item => ({
          ...item,
          exerciseId: next,
          sourceTemplateExerciseId: null,
          sourceTemplateExercise: null,
          sets: item.sets.map(set => ({ ...set, sourceTemplateSetId: null })),
        })),
      });
    },
    updateExercises: exerciseIds =>
      selectWorkoutExercises(setState, getState, exerciseIds),
    removeExercise: exerciseId =>
      removeWorkoutExercise(setState, getState, exerciseId),
    pauseWorkout: () => pauseWorkout(setState, getState),
    resumeWorkout: () => resumeWorkout(setState, getState),
    discardWorkout: () => setState({ currentWorkout: null }),
  }),
);
