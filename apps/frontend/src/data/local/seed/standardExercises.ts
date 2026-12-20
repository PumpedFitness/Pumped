import { exerciseMedia } from '@/assets/exercises';
import { EXERCISE_IDS, EXERCISE_TYPE_IDS, MUSCLE_GROUP_IDS } from './ids';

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

const descriptions = {
  dumbbell_bulgarian_split_squat_left:
    'Split squat with dumbbells and the rear foot on a bench.',
  cable_fly_crossovers: 'Standing chest fly with two cable handles.',
  calf_press_machine: 'Seated calf press against a footplate.',
  chest_fly_machine:
    'Seated fly bringing the handles together in front of the chest.',
  chest_press_machine: 'Seated horizontal press with machine handles.',
  clean: 'Barbell lift from the floor into a front squat catch.',
  hip_abduction_machine: 'Seated outward press against thigh pads.',
  hip_adduction_machine: 'Seated inward squeeze against thigh pads.',
  incline_barbell_bench_press: 'Barbell chest press on an incline bench.',
  incline_bench_press_smith_machine: 'Incline chest press with a guided bar.',
  lat_pulldown_machine: 'Seated vertical pull with independent handles.',
  lat_pulldown_close_grip_cable: 'Cable pulldown with a narrow neutral grip.',
  lateral_raise_cable: 'Single-arm shoulder raise from a low cable.',
  lateral_raise_machine: 'Seated shoulder raise against elbow pads.',
  leg_extension_machine: 'Seated knee extension against a shin pad.',
  lying_leg_curl_machine: 'Face-down hamstring curl against an ankle roller.',
  power_clean: 'Barbell lift from the floor with a catch above parallel.',
  preacher_curl_barbell:
    'Barbell curl with the upper arms resting on a sloped pad.',
  preacher_curl_machine: 'Machine curl with the upper arms supported on a pad.',
  seated_cable_row_wide_grip: 'Seated horizontal cable pull with a wide bar.',
  barbell_skull_crusher: 'Lying barbell triceps extension on a flat bench.',
  t_bar_row: 'Bent-over row with one end of the bar anchored.',
  triceps_rope_pushdown_unilateral: 'Single-arm cable pushdown with a rope.',
  back_extension: 'Weighted hip extension on an angled bench.',
  bow_overhead: 'Standing overhead press with a cambered bar.',
  bow_press: 'Flat press with a cambered bar.',
  box_squat: 'Barbell squat to a box.',
  cable_crunch: 'Kneeling crunch with an overhead rope.',
  chest_supported_t_bar_row: 'T-bar row with the chest supported on a pad.',
  dead_hang: 'Straight-arm hang from a pull-up bar.',
  decline_press: 'Barbell press on a decline bench.',
  dumbbell_chest_fly: 'Flat dumbbell fly with slightly bent elbows.',
  dumbbell_rdl: 'Hip hinge with a dumbbell in each hand.',
  dumbbell_row: 'Single-arm dumbbell row with bench support.',
  extended_plank: 'Long-lever plank with a weight plate on the back.',
  face_pull: 'High cable rope pull toward the face.',
  feet_up_press: 'Flat barbell press with both feet raised.',
  floor_press: 'Barbell press lying on the floor.',
  football_bar_row: 'Bent-over row with neutral grips on a multi-grip bar.',
  front_raise: 'Forward raise with two dumbbells.',
  front_squat: 'Squat with a barbell in the front rack.',
  good_morning: 'Standing hip hinge with a barbell across the shoulders.',
  hack_squat: 'Squat with a guided sled and shoulder pads.',
  half_rdl: 'Upper half of a barbell Romanian deadlift.',
  hammer_curl: 'Dumbbell curl with palms facing inward.',
  high_pull: 'Barbell pull from the floor into a high pull.',
  jefferson_curl:
    'Standing spinal roll-down with a barbell on a raised platform.',
  jefferson_row: 'Seated cable row with spinal flexion and extension.',
  jump_squat: 'Explosive barbell squat with a jump.',
  kang_squat: 'Barbell good morning combined with a squat.',
  kneeling_squat: 'Hip extension from a kneeling position.',
  landmine_row: 'Close-grip row holding the shaft of an anchored barbell.',
  leg_press: 'Angled sled leg press with a reclined backrest.',
  pallof_press: 'Standing anti-rotation press with a cable at chest height.',
  panda_pull: 'Wide-grip Olympic pull with a dip under the bar.',
  parallel_leg_raise: 'Straight-leg raise while supported on parallel bars.',
  pin_press: 'Barbell bench press starting from safety pins.',
  pin_squat: 'Barbell squat to safety pins.',
  pull_through: 'Hip hinge with a low cable rope between the legs.',
  pullover: 'Lying pullover with one dumbbell held in both hands.',
  pushdown: 'Cable elbow extension with a straight bar.',
  reverse_bow_press: 'Flat press with an inverted cambered bar.',
  seated_good_morning: 'Seated hip hinge with a barbell across the shoulders.',
  seated_palms_up_wrist_curl: 'Seated wrist flexion with an underhand grip.',
  seated_row: 'Seated pull with independent machine handles.',
  single_leg_rdl: 'Single-leg hip hinge with a barbell.',
  speed_squat: 'Barbell back squat with a fast ascent.',
  sumo_deadlift: 'Wide-stance barbell deadlift with hands inside the knees.',
  upright_row: 'Standing dumbbell pull with elbows leading upward.',
} satisfies Record<AdditionalKey, string>;

const equipment: Partial<
  Record<AdditionalKey, keyof typeof EXERCISE_TYPE_IDS>
> = {
  cable_crunch: 'machine',
  chest_supported_t_bar_row: 'machine',
  dead_hang: 'bodyweight',
  face_pull: 'machine',
  hack_squat: 'machine',
  jefferson_row: 'machine',
  kneeling_squat: 'bodyweight',
  leg_press: 'machine',
  pallof_press: 'machine',
  parallel_leg_raise: 'bodyweight',
  pull_through: 'machine',
  pushdown: 'machine',
  seated_row: 'machine',
};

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
      equipment[key] ?? (/machine|cable|pushdown/.test(key) ? 'machine' : null);
    return {
      id,
      name: media.hevyName,
      description: descriptions[key],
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
