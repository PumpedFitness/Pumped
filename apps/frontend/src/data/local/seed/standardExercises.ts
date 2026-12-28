import { exerciseMedia } from '@/assets/exercises';
import { EXERCISE_IDS, EXERCISE_TYPE_IDS, MUSCLE_GROUP_IDS } from './ids';
import {
  exerciseDescriptions,
  exerciseEquipment,
  exerciseHowTo,
} from './standardExerciseMetadata';

type MediaKey = keyof typeof exerciseMedia;
type Group = keyof typeof MUSCLE_GROUP_IDS;

// Preserve the original IDs used by onboarding, templates and saved history.
const starterKeys = {
  benchPress: 'flat_barbell_bench_press',
  overheadPress: 'standing_barbell_overhead_press',
  inclineDumbbellPress: 'incline_dumbbell_bench_press',
  lateralRaise: 'dumbbell_lateral_raise',
  tricepsPushdown: 'triceps_rope_pushdown',
  barbellRow: 'bent_over_barbell_row',
  deadlift: 'conventional_deadlift',
  latPulldown: 'lat_pulldown_cable',
  pullUp: 'pull_up',
  dumbbellCurl: 'dumbbell_biceps_curl',
  backSquat: 'back_squat',
  romanianDeadlift: 'barbell_romanian_deadlift',
  legPress: 'leg_press_horizontal_machine',
  calfRaise: 'standing_calf_raise_machine',
  plank: 'forearm_plank',
} as const satisfies Record<keyof typeof EXERCISE_IDS, MediaKey>;

type AdditionalKey = Exclude<
  MediaKey,
  (typeof starterKeys)[keyof typeof starterKeys]
>;

const groups = {
  dumbbell_bulgarian_split_squat_left: ['quads', 'glutes', 'hamstrings'],
  cable_fly_crossovers: ['chest', 'shoulders'],
  calf_press_machine: ['calves'],
  chest_fly_machine: ['chest', 'shoulders'],
  chest_press_machine: ['chest', 'shoulders', 'triceps'],
  clean: ['quads', 'glutes', 'hamstrings', 'traps'],
  hip_abduction_machine: ['glutes'],
  hip_adduction_machine: ['adductors'],
  incline_barbell_bench_press: ['chest', 'shoulders', 'triceps'],
  incline_bench_press_smith_machine: ['chest', 'shoulders', 'triceps'],
  lat_pulldown_machine: ['back', 'biceps'],
  lat_pulldown_close_grip_cable: ['back', 'biceps'],
  lateral_raise_cable: ['shoulders'],
  lateral_raise_machine: ['shoulders'],
  leg_extension_machine: ['quads'],
  lying_leg_curl_machine: ['hamstrings'],
  power_clean: ['quads', 'glutes', 'hamstrings', 'traps'],
  preacher_curl_barbell: ['biceps', 'forearms'],
  preacher_curl_machine: ['biceps', 'forearms'],
  seated_cable_row_wide_grip: ['back', 'biceps', 'traps'],
  barbell_skull_crusher: ['triceps'],
  t_bar_row: ['back', 'biceps', 'traps'],
  triceps_rope_pushdown_unilateral: ['triceps'],
  back_extension: ['back', 'glutes', 'hamstrings'],
  bow_overhead: ['shoulders', 'triceps'],
  bow_press: ['chest', 'shoulders', 'triceps'],
  box_squat: ['quads', 'glutes', 'hamstrings'],
  cable_crunch: ['abs'],
  chest_supported_t_bar_row: ['back', 'biceps', 'traps'],
  dead_hang: ['forearms', 'back'],
  decline_press: ['chest', 'triceps', 'shoulders'],
  dumbbell_chest_fly: ['chest', 'shoulders'],
  dumbbell_rdl: ['hamstrings', 'glutes', 'back'],
  dumbbell_row: ['back', 'biceps', 'traps'],
  extended_plank: ['abs', 'shoulders'],
  face_pull: ['shoulders', 'traps', 'back'],
  feet_up_press: ['chest', 'shoulders', 'triceps'],
  floor_press: ['chest', 'triceps', 'shoulders'],
  football_bar_row: ['back', 'biceps', 'traps'],
  front_raise: ['shoulders'],
  front_squat: ['quads', 'glutes', 'abs'],
  good_morning: ['hamstrings', 'glutes', 'back'],
  hack_squat: ['quads', 'glutes'],
  half_rdl: ['hamstrings', 'glutes', 'back'],
  hammer_curl: ['biceps', 'forearms'],
  high_pull: ['traps', 'shoulders', 'glutes', 'hamstrings'],
  jefferson_curl: ['back', 'hamstrings', 'abs'],
  jefferson_row: ['back', 'biceps', 'abs'],
  jump_squat: ['quads', 'glutes', 'calves'],
  kang_squat: ['quads', 'glutes', 'hamstrings', 'back'],
  kneeling_squat: ['glutes', 'quads'],
  landmine_row: ['back', 'biceps', 'traps'],
  leg_press: ['quads', 'glutes'],
  pallof_press: ['abs'],
  panda_pull: ['traps', 'back', 'glutes', 'quads'],
  parallel_leg_raise: ['abs'],
  pin_press: ['chest', 'triceps', 'shoulders'],
  pin_squat: ['quads', 'glutes', 'hamstrings'],
  pull_through: ['glutes', 'hamstrings'],
  pullover: ['back', 'chest'],
  pushdown: ['triceps'],
  reverse_bow_press: ['chest', 'shoulders', 'triceps'],
  seated_good_morning: ['back', 'glutes', 'hamstrings'],
  seated_palms_up_wrist_curl: ['forearms'],
  seated_row: ['back', 'biceps', 'traps'],
  single_leg_rdl: ['hamstrings', 'glutes', 'back'],
  speed_squat: ['quads', 'glutes', 'hamstrings'],
  sumo_deadlift: ['glutes', 'quads', 'hamstrings', 'adductors', 'back'],
  upright_row: ['shoulders', 'traps'],
} satisfies Record<AdditionalKey, Group[]>;

const mediaById = new Map<string, (typeof exerciseMedia)[MediaKey]>();
for (const key of Object.keys(starterKeys) as (keyof typeof starterKeys)[]) {
  mediaById.set(EXERCISE_IDS[key], exerciseMedia[starterKeys[key]]);
}

export const additionalExercises = (Object.keys(groups) as AdditionalKey[]).map(
  key => {
    const id = 'standard-exercise-' + key;
    const media = exerciseMedia[key];
    mediaById.set(id, media);
    const type =
      exerciseEquipment[key] ??
      (/machine/.test(key) || /\(machine\)/i.test(media.hevyName)
        ? 'machine'
        : /cable|pushdown/.test(key) || /\(cable\)/i.test(media.hevyName)
        ? 'cable'
        : /dumbbell/i.test(key) || /dumbbell/i.test(media.hevyName)
        ? 'dumbbell'
        : /barbell|clean|snatch|deadlift|squat|press|row|curl|pullover|good_morning|rdl|wrist|high_pull|landmine/i.test(
            key,
          ) || /barbell/i.test(media.hevyName)
        ? 'barbell'
        : 'bodyweight');
    return {
      id,
      name: media.hevyName,
      description: exerciseDescriptions[key],
      howTo: exerciseHowTo[key],
      typeId: type ? EXERCISE_TYPE_IDS[type] : null,
      muscleGroups: groups[key].map(group => MUSCLE_GROUP_IDS[group]),
    };
  },
);

export function normalizeExerciseName(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[-‐‑–—]+/g, ' ')
    .replace(/\s+/g, ' ');
}

// Keep variants separate unless the two titles describe the same movement.
const aliases: Partial<Record<MediaKey, string[]>> = {
  pallof_press: ['Paloff Press'],
  incline_dumbbell_bench_press: [
    'Incline Dumbbell Press',
    'Incline Dumbbell Bench Press',
  ],
  dumbbell_biceps_curl: [
    'Dumbbell Curl',
    'Dumbbell Biceps Curl',
    'Biceps Curl (Dumbbell)',
  ],
  forearm_plank: ['Forearm Plank'],
  chest_fly_machine: ['Butterfly (Pec Deck)', 'Pec Deck'],
  leg_press: ['Angled Leg Press', '45 Degree Leg Press'],
  leg_press_horizontal_machine: ['Horizontal Leg Press'],
  pushdown: ['Straight Bar Triceps Pushdown'],
  pin_squat: ['Pin Squat'],
  pin_press: ['Pin Press'],
  front_squat: ['Front Squat (Barbell)'],
  box_squat: ['Box Squat'],
  seated_good_morning: ['Seated Good Morning'],
  single_leg_rdl: ['Single Leg RDL'],
  dumbbell_rdl: ['Dumbbell Romanian Deadlift'],
  dumbbell_row: ['Bent Over Row (Dumbbell)'],
  jump_squat: ['Jump Squats'],
  speed_squat: ['Speed Squats'],
};

const hevyIds = new Map<string, string>();
for (const [id, media] of mediaById) {
  hevyIds.set(normalizeExerciseName(media.hevyName), id);
}
for (const key of Object.keys(aliases) as MediaKey[]) {
  const id = hevyIds.get(normalizeExerciseName(exerciseMedia[key].hevyName));
  if (!id) throw new Error('Missing standard exercise: ' + key);
  for (const alias of aliases[key] ?? [])
    hevyIds.set(normalizeExerciseName(alias), id);
}

type ExerciseIdentity = { id: string; name: string };

// Only exact title/note pairs identify a different movement. Never interpret
// arbitrary training comments or infer a variation from a partial match.
const noteVariants: Record<string, Record<string, MediaKey>> = {
  'bench press (barbell)': {
    'bow bar': 'bow_press',
    'pin press': 'pin_press',
    'reverse bow bar bench': 'reverse_bow_press',
  },
  'squat (barbell)': {
    'box squar': 'box_squat',
    'box squat': 'box_squat',
    'speed squats': 'speed_squat',
    'jump squats': 'jump_squat',
  },
  'overhead press (barbell)': {
    bowbar: 'bow_overhead',
    'bow bar': 'bow_overhead',
  },
  'bent over row (barbell)': { 'football bar row': 'football_bar_row' },
  'good morning (barbell)': {
    seated: 'seated_good_morning',
    'kang squat': 'kang_squat',
  },
  'sissy squat (weighted)': { 'kneeling squat': 'kneeling_squat' },
  snatch: { 'panda pull': 'panda_pull' },
  'seated cable row bar wide grip': { 'as a jefferson row': 'jefferson_row' },
  plank: {
    'extended plank': 'extended_plank',
  },
  'lat pulldown (cable)': {
    'different grip like very narrow': 'lat_pulldown_close_grip_cable',
    'close grip': 'lat_pulldown_close_grip_cable',
  },
};

export function hevyExerciseName(title: string, note: string) {
  const variants = noteVariants[normalizeExerciseName(title)];
  const variation = normalizeExerciseName(note).replace(
    /^\d+(?:[.,]\d+)?\s*kg\s+/,
    '',
  );
  const key = variants?.[variation];
  return exerciseMedia[key]?.hevyName ?? title;
}

export function exerciseImportIds(rows: ExerciseIdentity[]) {
  const ids = new Set(rows.map(row => row.id));
  const result = new Map(
    rows.map(row => [normalizeExerciseName(row.name), row.id]),
  );
  // Reuse the saved ID even if the earlier import used a spelling variant.
  const saved = new Map<string, string>();
  for (const [name, id] of result) {
    const standardId = hevyIds.get(name);
    if (standardId) saved.set(standardId, id);
  }
  for (const [name, id] of hevyIds) {
    const target = ids.has(id) ? id : saved.get(id);
    if (target && !result.has(name)) result.set(name, target);
  }
  return result;
}

export function standardMedia(exercise: ExerciseIdentity) {
  const importedId = hevyIds.get(normalizeExerciseName(exercise.name));
  return (
    mediaById.get(exercise.id) ??
    (importedId ? mediaById.get(importedId) : undefined)
  );
}
