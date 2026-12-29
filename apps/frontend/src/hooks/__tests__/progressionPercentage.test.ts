import { DEFAULT_PERCENTAGE_GOAL } from '@/domain/sets/progressionGoals';
import type { SetTypeFieldDef } from '@/types/setType';
import type { PerformedSet } from '@/types/workout';
import { suggestPercentageWeight } from '@/domain/progression/progressionPercentage';

const weightField: SetTypeFieldDef = {
  id: 'BACK_OFF:weight',
  setTypeId: 'BACK_OFF',
  name: 'Weight',
  dataType: 'number',
  unit: 'amount',
  position: 0,
  config: { decimals: 2 },
};

function loggedSet(
  setType: string,
  weight: number,
  reps: number,
): PerformedSet {
  return {
    id: String(weight),
    workoutSessionId: 'workout',
    exerciseId: 'exercise',
    exercisePosition: 0,
    setPosition: 0,
    supersetId: null,
    setType,
    restSeconds: null,
    fieldDefinitions: [
      { fieldId: 'load', name: 'Weight', unit: 'amount' },
      { fieldId: 'count', name: 'Reps' },
    ],
    fieldValues: [
      { fieldId: 'load', number: weight },
      { fieldId: 'count', number: reps },
    ],
    performedAt: null,
    importId: null,
  };
}

const performed = [
  loggedSet('NORMAL', 100, 6),
  loggedSet('NORMAL', 80, 8),
  loggedSet('WARMUP', 200, 1),
];

test('Back-off targets 75% of the best estimated 1RM in the previous workout', () => {
  const suggestion = suggestPercentageWeight(
    DEFAULT_PERCENTAGE_GOAL,
    [weightField],
    performed,
    new Map(),
    'kg',
  );
  expect(suggestion?.fieldSuggestions?.[0]).toMatchObject({
    fieldId: weightField.id,
    value: 90,
  });
});

test('the last-set reference uses the latest non-warm-up set load', () => {
  const suggestion = suggestPercentageWeight(
    { ...DEFAULT_PERCENTAGE_GOAL, basis: 'lastSet' },
    [weightField],
    performed,
    new Map(),
    'lbs',
  );
  expect(suggestion?.weightKg).toBe(60);
  expect(suggestion?.displayText).toContain('lb');
});

test('warm-up history alone leaves the weight suggestion empty', () => {
  expect(
    suggestPercentageWeight(
      DEFAULT_PERCENTAGE_GOAL,
      [weightField],
      [loggedSet('WARMUP', 100, 6)],
      new Map(),
      'kg',
    ),
  ).toBeNull();
});
