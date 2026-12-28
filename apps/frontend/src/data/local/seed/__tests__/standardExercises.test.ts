import {
  defaultExerciseCatalog,
  missingStandardExerciseFields,
} from '../exerciseCatalog';
import { exerciseMedia } from '@/assets/exercises';
import { EXERCISE_IDS, EXERCISE_TYPE_IDS } from '@/data/local/seed/ids';
import {
  additionalExercises,
  exerciseImportIds,
  hevyExerciseName,
  normalizeExerciseName,
  standardMedia,
} from '@/data/local/seed/standardExercises';

jest.mock('@/components/body', () => ({ BODY_HIGHLIGHTER_MUSCLE_GROUPS: [] }));

const catalog = defaultExerciseCatalog();

it('seeds the complete default set and preserves existing imports', () => {
  expect(catalog).toHaveLength(84);
  expect(new Set(catalog.map(row => row.id)).size).toBe(84);
  for (const row of catalog) {
    expect(row.description).toBeTruthy();
    expect(row.howTo?.trim()).toBeTruthy();
    expect(row.typeId).toBeTruthy();
    expect(row.muscleGroups.length).toBeGreaterThan(0);
  }
  const existing = { name: '  preacher  CURL (Barbell) ' };
  const additions = defaultExerciseCatalog([existing]);
  expect(additions).toHaveLength(83);
  expect(additions.some(row => row.name === 'Preacher Curl (Barbell)')).toBe(
    false,
  );
  expect(standardMedia({ ...existing, id: 'existing' })).toBe(
    exerciseMedia.preacher_curl_barbell,
  );
});

it('classifies the available equipment types and covers all built-ins', () => {
  expect(catalog).toHaveLength(84);
  expect(new Set(catalog.map(row => row.typeId))).toEqual(
    new Set(
      Object.values(EXERCISE_TYPE_IDS).filter(
        id =>
          id !== EXERCISE_TYPE_IDS.band && id !== EXERCISE_TYPE_IDS.kettlebell,
      ),
    ),
  );
  expect(
    catalog.find(row => row.name === 'Cable Triceps Pushdown')?.typeId,
  ).toBe(EXERCISE_TYPE_IDS.cable);
  expect(
    catalog.find(row => row.id === 'standard-exercise-back_extension')?.typeId,
  ).toBe(EXERCISE_TYPE_IDS.plate);
  expect(catalog.find(row => row.name === 'Barbell Bench Press')?.typeId).toBe(
    EXERCISE_TYPE_IDS.barbell,
  );
  expect(catalog.find(row => row.name === 'Dumbbell Curl')?.typeId).toBe(
    EXERCISE_TYPE_IDS.dumbbell,
  );
  expect(catalog.find(row => row.name === 'Pull-Up')?.typeId).toBe(
    EXERCISE_TYPE_IDS.bodyweight,
  );
});

it('backfills missing standard fields while keeping saved edits', () => {
  const standard = {
    typeId: EXERCISE_TYPE_IDS.barbell,
    howTo: 'Use the bar with a steady tempo.',
    muscleGroups: ['chest', 'triceps'],
  };
  expect(
    missingStandardExerciseFields(
      { typeId: null, howTo: '  ', muscleGroups: [] },
      standard,
    ),
  ).toEqual(standard);
  expect(
    missingStandardExerciseFields(
      {
        typeId: EXERCISE_TYPE_IDS.dumbbell,
        howTo: 'My saved cue.',
        muscleGroups: ['custom-muscle'],
      },
      standard,
    ),
  ).toEqual({});
});

it('gives each standard exercise a distinct animation and preview', () => {
  const media = catalog.map(standardMedia);
  expect(new Set(media).size).toBe(catalog.length);
  expect(media).toHaveLength(Object.keys(exerciseMedia).length);
  for (const entry of media) {
    expect(entry?.thumbnail).toBeDefined();
    expect(entry?.animation).toBeDefined();
  }
  for (const exercise of additionalExercises) {
    expect(exercise.muscleGroups.length).toBeGreaterThan(0);
  }
});

it('maps all Hevy titles to the same IDs used by the library', () => {
  const ids = exerciseImportIds(catalog);
  const titles = Object.values(exerciseMedia).filter(item => item.hevyName);
  expect(titles).toHaveLength(84);
  for (const media of titles) {
    const id = ids.get(normalizeExerciseName(media.hevyName!));
    expect(id).toBeDefined();
    expect(standardMedia({ id: id!, name: 'Renamed' })).toBe(media);
  }
});

it('respects previous imports and never points to a missing starter', () => {
  const imported = { id: 'existing', name: ' Bench  Press (Barbell) ' };
  const title = 'bench press (barbell)';
  expect(exerciseImportIds([]).has(title)).toBe(false);
  expect(exerciseImportIds(catalog).get(title)).toBe(EXERCISE_IDS.benchPress);
  expect(exerciseImportIds([...catalog, imported]).get(title)).toBe(
    imported.id,
  );
  expect(standardMedia(imported)).toBe(exerciseMedia.flat_barbell_bench_press);
  expect(standardMedia({ id: 'custom', name: 'Custom' })).toBeUndefined();
});

it('keeps normalized names unique and reuses previously imported aliases', () => {
  expect(
    new Set(catalog.map(row => normalizeExerciseName(row.name))).size,
  ).toBe(catalog.length);
  const old = { id: 'old-pallof', name: ' Paloff PRESS ' };
  const defaults = defaultExerciseCatalog([old]);
  expect(defaults).toHaveLength(83);
  const ids = exerciseImportIds([...defaults, old]);
  expect(ids.get('pallof press')).toBe(old.id);
  expect(standardMedia(old)).toBe(exerciseMedia.pallof_press);
  expect(ids.get('incline bench press (dumbbell)')).toBe(
    EXERCISE_IDS.inclineDumbbellPress,
  );
  expect(ids.get('bicep curl (dumbbell)')).toBe(EXERCISE_IDS.dumbbellCurl);
  expect(ids.get('leg press (machine)')).not.toBe(EXERCISE_IDS.legPress);
  expect(ids.get('triceps pushdown')).not.toBe(EXERCISE_IDS.tricepsPushdown);
  expect(ids.get('butterfly (pec deck)')).toBe(ids.get('chest fly (machine)'));
  const reseeded = defaultExerciseCatalog(catalog);
  expect(
    reseeded.every(row => catalog.some(entry => entry.id === row.id)),
  ).toBe(true);
});

it('matches only explicit variations to the corresponding standard exercise', () => {
  expect(hevyExerciseName('Good Morning (Barbell)', 'Seated')).toBe(
    'Seated Good Morning (Barbell)',
  );
  expect(hevyExerciseName('Good Morning (Barbell)', 'Kang squat')).toBe(
    'Kang Squat',
  );
  expect(hevyExerciseName('Snatch', 'Panda pull')).toBe('Panda Pull');
  expect(hevyExerciseName('Deadlift (Barbell)', 'Panda??')).toBe(
    'Deadlift (Barbell)',
  );
  expect(
    hevyExerciseName('Seated Cable Row - Bar Wide Grip', 'As a jefferson row'),
  ).toBe('Jefferson Row');
  expect(hevyExerciseName('Custom', 'Seated')).toBe('Custom');
});
