import { createCurrentWorkoutSet } from '@/stores/workoutDraft';
// Superset-aware reducers for the live workout draft.
//
// A round is the unit inside a superset: adding one gives every member a set,
// removing one takes a set from every member. Keeping that here rather than in
// the store means the "all members stay level" rule has exactly one home.

import { randomUUID } from 'expo-crypto';
import {
  alignSetCount,
  blockExercises,
  moveInArray,
  groupIntoBlocks,
  normalizeSupersets,
} from '@/domain/workouts/supersets';
import {
  normalizeCurrentWorkoutExercises,
  type CurrentWorkout,
  type CurrentWorkoutExercise,
} from '@/domain/workouts/currentWorkoutModel';

function membersOf(
  workout: CurrentWorkout,
  supersetId: string,
): CurrentWorkoutExercise[] {
  const block = groupIntoBlocks(workout.exercises, workout.supersets).find(
    candidate =>
      candidate.kind === 'superset' && candidate.group.id === supersetId,
  );
  return block?.kind === 'superset' ? block.exercises : [];
}

/** Re-settles membership after exercises were removed or reselected, so a group
 *  left with one member stops pretending to be a superset. */
export function settleWorkoutSupersets(
  workout: CurrentWorkout,
  exercises: CurrentWorkoutExercise[],
): CurrentWorkout {
  const settled = normalizeSupersets(exercises, workout.supersets);
  return {
    ...workout,
    exercises: normalizeCurrentWorkoutExercises(settled.exercises),
    supersets: settled.groups,
  };
}

/** Adds a round: one new set on every member. */
export function addSupersetRound(
  workout: CurrentWorkout,
  rest: number | null,
  supersetId: string,
): CurrentWorkout {
  const members = membersOf(workout, supersetId);
  if (members.length === 0) {
    return workout;
  }
  const memberIndexById = new Map(
    members.map((member, index) => [member.id, index] as const),
  );

  return {
    ...workout,
    exercises: normalizeCurrentWorkoutExercises(
      workout.exercises.map(exercise => {
        const memberIndex = memberIndexById.get(exercise.id);
        if (memberIndex === undefined) {
          return exercise;
        }
        return {
          ...exercise,
          sets: [
            ...exercise.sets,
            createCurrentWorkoutSet(exercise.sets.length, rest),
          ],
        };
      }),
    ),
  };
}

/** Removes a round from every member. The last round is kept — a superset with
 *  no rounds is not a thing, and dropping it would delete the exercises. */
export function removeSupersetRound(
  workout: CurrentWorkout,
  supersetId: string,
  roundIndex: number,
): CurrentWorkout {
  const members = membersOf(workout, supersetId);
  const rounds = Math.max(...members.map(member => member.sets.length), 0);
  if (members.length === 0 || rounds <= 1) {
    return workout;
  }
  const memberIds = new Set(members.map(member => member.id));

  return {
    ...workout,
    exercises: normalizeCurrentWorkoutExercises(
      workout.exercises.map(exercise =>
        memberIds.has(exercise.id)
          ? {
              ...exercise,
              sets: exercise.sets.filter((_, index) => index !== roundIndex),
            }
          : exercise,
      ),
    ),
  };
}

/** The round a member's set sits in, for the remove-round confirmation. */
export function roundIndexOfSet(
  exercise: CurrentWorkoutExercise,
  setId: string,
): number {
  return exercise.sets.findIndex(set => set.id === setId);
}

export type BlockChange =
  | { kind: 'move'; from: number; to: number }
  | { kind: 'combine'; from: number; to: number }
  | { kind: 'split'; from: number };

export function changeWorkoutBlocks(
  workout: CurrentWorkout,
  change: BlockChange,
  rest: number | null,
): CurrentWorkout {
  const blocks = groupIntoBlocks(workout.exercises, workout.supersets);
  const source = blocks[change.from];
  if (!source) return workout;
  if (change.kind === 'split') {
    if (source.kind !== 'superset') return workout;
    return settleWorkoutSupersets(
      workout,
      workout.exercises.map(item =>
        item.supersetId === source.group.id
          ? { ...item, supersetId: null }
          : item,
      ),
    );
  }
  const target = blocks[change.to];
  if (!target || target === source) return workout;
  if (change.kind === 'move') {
    return settleWorkoutSupersets(
      workout,
      moveInArray(blocks, change.from, change.to).flatMap(blockExercises),
    );
  }
  const group =
    target.kind === 'superset'
      ? target.group
      : source.kind === 'superset'
      ? source.group
      : { id: randomUUID(), restSeconds: null, transitionRestSeconds: null };
  // Keep the longer member intact. Only pad shorter members with unlogged sets.
  const members = [...blockExercises(target), ...blockExercises(source)];
  const rounds = Math.max(...members.map(item => item.sets.length));
  const merged = members.map(member => ({
    ...member,
    supersetId: group.id,
    sets: alignSetCount(member.sets, rounds, () =>
      createCurrentWorkoutSet(0, rest),
    ),
  }));
  const exercises = blocks.flatMap(block =>
    block === source ? [] : block === target ? merged : blockExercises(block),
  );
  return settleWorkoutSupersets(
    {
      ...workout,
      supersets: [
        ...workout.supersets.filter(item => item.id !== group.id),
        group,
      ],
    },
    exercises,
  );
}
