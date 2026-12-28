import { eq, type InferInsertModel } from 'drizzle-orm';
import {
  BODY_HIGHLIGHTER_MUSCLE_GROUPS,
  type MuscleGroupBodyPartKey,
} from '@/lib/muscleGroups';
import type { db } from '@/data/local/database';
import { exercises, exerciseTypes, muscleGroups } from '@/data/local/schema';
import { EXERCISE_IDS, EXERCISE_TYPE_IDS, MUSCLE_GROUP_IDS } from './ids';

import { additionalExercises, standardMedia } from './standardExercises';

type LocalDatabase = typeof db;
type ExerciseInsert = InferInsertModel<typeof exercises>;

const EXERCISE_TYPES = [
  { id: EXERCISE_TYPE_IDS.machine, name: 'Machine' },
  { id: EXERCISE_TYPE_IDS.band, name: 'Band' },
  { id: EXERCISE_TYPE_IDS.bodyweight, name: 'Bodyweight' },
  { id: EXERCISE_TYPE_IDS.barbell, name: 'Barbell' },
  { id: EXERCISE_TYPE_IDS.dumbbell, name: 'Dumbbell' },
  { id: EXERCISE_TYPE_IDS.cable, name: 'Cable' },
  { id: EXERCISE_TYPE_IDS.plate, name: 'Plate' },
  { id: EXERCISE_TYPE_IDS.kettlebell, name: 'Kettlebell' },
];

const MUSCLE_GROUPS = BODY_HIGHLIGHTER_MUSCLE_GROUPS.map(group => ({
  id: group.id,
  name: group.name,
}));

const starters: Omit<ExerciseInsert, 'createdAt'>[] = [
  exercise(
    'benchPress',
    'Barbell Bench Press',
    'Flat barbell press.',
    ['chest', 'shoulders', 'triceps'],
    EXERCISE_TYPE_IDS.barbell,
    'Lie on the bench with your eyes under the bar and feet planted. Grip just outside shoulder width, lower the bar to your mid-chest with elbows angled slightly in, then press up until your arms are straight.',
  ),
  exercise(
    'overheadPress',
    'Overhead Press',
    'Standing barbell press.',
    ['shoulders', 'triceps'],
    EXERCISE_TYPE_IDS.barbell,
    'Stand tall with the bar at your upper chest and hands just outside your shoulders. Brace your trunk, press the bar overhead while keeping it close, then lower it under control to your shoulders.',
  ),
  exercise(
    'inclineDumbbellPress',
    'Incline Dumbbell Press',
    'Dumbbell press on an incline bench.',
    ['chest', 'shoulders', 'triceps'],
    EXERCISE_TYPE_IDS.dumbbell,
    'Set the bench to a low incline and hold dumbbells beside your upper chest. Press them up over your shoulders without clashing, then lower until your elbows are just below the bench.',
  ),
  exercise(
    'lateralRaise',
    'Dumbbell Lateral Raise',
    'Shoulder isolation raise.',
    ['shoulders'],
    EXERCISE_TYPE_IDS.dumbbell,
    'Stand with dumbbells by your thighs and a soft bend in your elbows. Raise your arms out to the sides to about shoulder height, then lower slowly without swinging.',
  ),
  exercise(
    'tricepsPushdown',
    'Cable Triceps Pushdown',
    'Cable elbow extension.',
    ['triceps'],
    EXERCISE_TYPE_IDS.cable,
    'Set the cable high and hold the rope with elbows tucked by your sides. Extend your elbows to press the rope down and slightly apart, then return until your forearms are near parallel with the floor.',
  ),
  exercise(
    'barbellRow',
    'Barbell Row',
    'Bent-over barbell pull.',
    ['back', 'biceps'],
    EXERCISE_TYPE_IDS.barbell,
    'Hinge until your torso is inclined and hold the bar below your shoulders. Pull it toward your lower ribs while keeping your back steady, then lower until your arms are long.',
  ),
  exercise(
    'deadlift',
    'Conventional Deadlift',
    'Barbell pull from the floor.',
    ['back', 'glutes', 'hamstrings', 'forearms', 'traps'],
    EXERCISE_TYPE_IDS.barbell,
    'Stand with the bar over mid-foot and hands just outside your legs. Brace, push the floor away and stand with the bar close to your body. Hinge back to lower it to the floor.',
  ),
  exercise(
    'latPulldown',
    'Lat Pulldown',
    'Vertical cable pull to the upper chest.',
    ['back', 'biceps'],
    EXERCISE_TYPE_IDS.cable,
    'Sit tall and grip the bar wider than shoulder width. Pull it to your upper chest by driving elbows down, then let your arms rise under control without leaning back.',
  ),
  exercise(
    'pullUp',
    'Pull-Up',
    'Bodyweight vertical pull.',
    ['back', 'biceps'],
    EXERCISE_TYPE_IDS.bodyweight,
    'Hang from a bar with hands just wider than your shoulders. Pull your elbows toward your ribs until your chin clears the bar, then lower to a controlled full hang.',
  ),
  exercise(
    'dumbbellCurl',
    'Dumbbell Curl',
    'Standing two-arm dumbbell curl.',
    ['biceps', 'forearms'],
    EXERCISE_TYPE_IDS.dumbbell,
    'Stand with a dumbbell in each hand and palms facing forward. Curl the weights toward your shoulders while keeping elbows near your sides, then lower slowly to straight arms.',
  ),
  exercise(
    'backSquat',
    'Barbell Back Squat',
    'Barbell squat.',
    ['quads', 'glutes', 'hamstrings'],
    EXERCISE_TYPE_IDS.barbell,
    'Set the bar across your upper back and stand with feet about shoulder width. Sit between your hips until your thighs are at least parallel, then drive through your whole foot to stand.',
  ),
  exercise(
    'romanianDeadlift',
    'Romanian Deadlift',
    'Hip hinge with a controlled eccentric.',
    ['hamstrings', 'glutes', 'back'],
    EXERCISE_TYPE_IDS.barbell,
    'Hold the bar in front of your thighs with knees softly bent. Push your hips back and lower the bar along your legs until you feel a hamstring stretch, then drive hips forward to stand.',
  ),
  exercise(
    'legPress',
    'Leg Press',
    'Machine-based compound leg press.',
    ['quads', 'glutes'],
    EXERCISE_TYPE_IDS.machine,
    'Sit with your back supported and feet about shoulder width on the platform. Release the safeties, lower until your knees bend comfortably, then press through your feet without locking your knees.',
  ),
  exercise(
    'calfRaise',
    'Standing Calf Raise',
    'Standing plantar flexion.',
    ['calves'],
    EXERCISE_TYPE_IDS.machine,
    'Set your shoulders under the pads and place the balls of your feet on the platform. Lower your heels into a comfortable stretch, then rise onto your toes and pause briefly.',
  ),
  exercise(
    'plank',
    'Plank',
    'Isometric trunk hold.',
    ['abs'],
    EXERCISE_TYPE_IDS.bodyweight,
    'Place forearms on the floor with elbows under shoulders and legs extended. Brace your abdomen and glutes to keep a straight line from head to heels, then hold while breathing steadily.',
  ),
];

function exercise(
  id: keyof typeof EXERCISE_IDS,
  name: string,
  description: string,
  groups: MuscleGroupBodyPartKey[],
  typeId: string | null,
  howTo: string,
): Omit<ExerciseInsert, 'createdAt'> {
  return {
    id: EXERCISE_IDS[id],
    name,
    description,
    howTo,
    typeId,
    muscleGroups: groups.map(group => MUSCLE_GROUP_IDS[group]),
  };
}

export function missingStandardExerciseFields(
  row: Pick<ExerciseInsert, 'typeId' | 'howTo' | 'muscleGroups'>,
  standard: Pick<ExerciseInsert, 'typeId' | 'howTo' | 'muscleGroups'>,
): Partial<ExerciseInsert> {
  const missing: Partial<ExerciseInsert> = {};
  if (row.typeId === null) missing.typeId = standard.typeId;
  if (!row.howTo?.trim()) missing.howTo = standard.howTo;
  if (row.muscleGroups.length === 0)
    missing.muscleGroups = standard.muscleGroups;
  return missing;
}

// Starter IDs are referenced directly by templates. For the other defaults,
// reuse existing imports by name so their history stays attached.
export function defaultExerciseCatalog(
  existing: { id?: string; name: string }[] = [],
) {
  const present = new Set(
    existing.map(row => standardMedia({ id: row.id ?? '', name: row.name })),
  );
  return [
    ...starters,
    ...additionalExercises.filter(item => !present.has(standardMedia(item))),
  ];
}

export function seedExerciseCatalog(
  database: LocalDatabase,
  now: number,
): void {
  database
    .insert(exerciseTypes)
    .values(EXERCISE_TYPES.map(type => ({ ...type, createdAt: now })))
    .onConflictDoNothing()
    .run();
  database
    .insert(muscleGroups)
    .values(MUSCLE_GROUPS.map(group => ({ ...group, createdAt: now })))
    .onConflictDoNothing()
    .run();
  const existingRows = database
    .select({
      id: exercises.id,
      name: exercises.name,
      typeId: exercises.typeId,
      howTo: exercises.howTo,
      muscleGroups: exercises.muscleGroups,
    })
    .from(exercises)
    .all();
  const standardByMedia = new Map(
    [...starters, ...additionalExercises].map(item => [
      standardMedia(item),
      item,
    ]),
  );
  for (const row of existingRows) {
    const media = standardMedia(row);
    const standard = media ? standardByMedia.get(media) : undefined;
    if (!standard) continue;
    const missing = missingStandardExerciseFields(row, standard);
    if (Object.keys(missing).length > 0) {
      database
        .update(exercises)
        .set(missing)
        .where(eq(exercises.id, row.id))
        .run();
    }
  }
  database
    .insert(exercises)
    .values(
      defaultExerciseCatalog(existingRows).map(item => ({
        ...item,
        createdAt: now,
      })),
    )
    .onConflictDoNothing()
    .run();
}
