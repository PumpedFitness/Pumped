import type { EXERCISE_TYPE_IDS } from './ids';

export const exerciseDescriptions = {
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
} satisfies Record<string, string>;

export const exerciseHowTo = {
  dumbbell_bulgarian_split_squat_left:
    'Hold dumbbells at your sides and place one foot behind you on a bench. Lower until the front thigh is near parallel, keeping the front knee tracking over the foot, then push through that foot to stand.',
  cable_fly_crossovers:
    'Set both pulleys around shoulder height and take a handle in each hand. With elbows softly bent, sweep your hands together in front of your chest, then return until you feel a controlled chest stretch.',
  calf_press_machine:
    'Sit with the balls of your feet on the platform and knees softly bent. Let your heels lower, then press through the balls of your feet to point your toes and squeeze your calves.',
  chest_fly_machine:
    'Adjust the seat so the handles are level with your chest. Bring your arms together with a slight elbow bend, then open until you feel a gentle stretch without letting the shoulders roll forward.',
  chest_press_machine:
    'Adjust the seat so the handles align with mid-chest and grip them evenly. Press forward without locking your elbows, then return until your elbows are just behind your torso.',
  clean:
    'Stand with the bar over mid-foot and grip just outside your legs. Extend hips and knees to accelerate the bar close to your body, then rotate under it and catch across your shoulders before standing tall.',
  hip_abduction_machine:
    'Sit with knees against the pads and hold the handles for support. Press your knees outward smoothly, pause, then return until the pads come together without bouncing.',
  hip_adduction_machine:
    'Sit with the pads against your inner thighs and hold the handles. Squeeze your thighs together through a comfortable range, then let the pads open slowly under control.',
  incline_barbell_bench_press:
    'Set a low incline and lie with eyes under the bar. Lower it to your upper chest with wrists stacked over elbows, then press up while keeping your shoulder blades braced.',
  incline_bench_press_smith_machine:
    'Set the bench under the guided bar at a low incline and position the bar over your upper chest. Lower with control, then press up and rotate the bar into its hooks at the finish.',
  lat_pulldown_machine:
    'Sit tall with thighs secured and grip the handles overhead. Pull your elbows down toward your sides, bringing the handles toward your upper chest, then return overhead without shrugging.',
  lat_pulldown_close_grip_cable:
    'Sit with thighs secured and hold the close neutral handle. Lean back only slightly, pull the handle toward your upper chest by driving elbows down, then return to a full controlled reach.',
  lateral_raise_cable:
    'Stand side-on to a low cable and hold the handle in your outside hand. Raise that arm out to shoulder height with a soft elbow, then lower slowly while keeping your torso still.',
  lateral_raise_machine:
    'Sit with elbows against the pads and shoulders relaxed. Raise your upper arms out until they reach shoulder height, then lower the pads slowly without shrugging.',
  leg_extension_machine:
    'Adjust the backrest and shin pad so the pad rests just above your ankles. Straighten your knees until your legs are nearly level, squeeze briefly, then lower under control.',
  lying_leg_curl_machine:
    'Lie face down with the roller just above your heels and hips settled on the pad. Curl your heels toward your glutes without lifting your hips, then lower until your legs are nearly straight.',
  power_clean:
    'Set up with the bar over mid-foot and grip just outside your legs. Drive through the floor and extend powerfully, then drop under to catch the bar on your shoulders with elbows forward and stand.',
  preacher_curl_barbell:
    'Sit with upper arms supported on the preacher pad and hold the bar below you. Curl until your forearms are upright without lifting your elbows, then lower until your arms are nearly straight.',
  preacher_curl_machine:
    'Set the seat so your upper arms rest fully on the pad and grip the handles. Curl toward your shoulders, then extend your elbows slowly without letting the weight stack slam.',
  seated_cable_row_wide_grip:
    'Sit with feet braced and hold the wide bar. Pull it toward your upper abdomen while drawing elbows back, then reach forward until your shoulder blades separate without rounding your lower back.',
  barbell_skull_crusher:
    'Lie on a bench holding the bar above your shoulders with arms straight. Bend your elbows to lower the bar toward your forehead, then extend your elbows to return while keeping upper arms steady.',
  t_bar_row:
    'Straddle the anchored bar and hold its close handle with a hinged, braced torso. Pull the bar toward your lower chest, then lower until your arms are long without rounding your back.',
  triceps_rope_pushdown_unilateral:
    'Stand facing a high cable and hold one end of the rope with your elbow tucked. Extend your elbow to press the handle down beside your hip, then return slowly without moving your upper arm.',
  back_extension:
    'Hold a weight plate against your chest and set the pad just below your hip crease. Hinge at the hips to lower your torso, then raise until your body forms a straight line without arching past neutral.',
  bow_overhead:
    'Stand with the cambered bar at your upper chest and hands comfortably wide. Brace and press overhead while keeping ribs down, then lower the bar to your shoulders under control.',
  bow_press:
    'Lie on a flat bench and hold the cambered bar above your chest. Lower it to mid-chest with elbows slightly tucked, then press up while keeping your shoulder blades set.',
  box_squat:
    'Stand in front of a box with the bar across your upper back. Sit your hips back until you touch the box lightly without relaxing, then drive through your feet to stand.',
  cable_crunch:
    'Kneel facing a high cable while holding the rope beside your head. Curl your ribs toward your pelvis without moving your hips, then return upright slowly against the cable.',
  chest_supported_t_bar_row:
    'Set your chest against the pad and grip the handles with arms extended. Pull your elbows back until the handles reach your ribs, then lower fully while keeping your chest supported.',
  dead_hang:
    'Grip the pull-up bar just wider than shoulder width and let your body hang. Keep shoulders gently active and legs still. Hold for time, then step down rather than dropping.',
  decline_press:
    'Secure your feet on a decline bench and hold the bar over your lower chest. Lower it under control, touch lightly, then press to straight arms while keeping your shoulders braced.',
  dumbbell_chest_fly:
    'Lie on a flat bench with dumbbells above your chest and elbows softly bent. Open your arms in an arc until you feel a gentle chest stretch, then bring the weights together over your chest.',
  dumbbell_rdl:
    'Hold dumbbells in front of your thighs with knees softly bent. Push hips back as the weights travel close to your legs, then drive hips forward to stand when hamstrings feel stretched.',
  dumbbell_row:
    'Support one hand and knee on a bench with a dumbbell in the other hand. Pull the weight toward your hip with elbow close, then lower until your arm hangs straight without twisting your torso.',
  extended_plank:
    'Have a partner place a light plate securely across your upper back. Set your forearms on the floor with elbows slightly ahead of shoulders, then brace your trunk and glutes to hold a straight body line.',
  face_pull:
    'Set a rope around face height and hold both ends with thumbs pointing back. Pull toward your face while spreading your hands and keeping elbows high, then extend your arms slowly.',
  feet_up_press:
    'Lie on a flat bench with feet raised and knees bent, keeping your trunk braced. Lower the bar to mid-chest, then press to straight arms without letting your hips shift.',
  floor_press:
    'Lie on the floor under the bar with knees bent and wrists above elbows. Lower until your upper arms touch the floor softly, pause, then press back up without bouncing.',
  football_bar_row:
    'Hinge forward while holding the neutral handles of the multi-grip bar. Pull the bar toward your lower ribs with elbows close, then lower to a full reach while keeping your back braced.',
  front_raise:
    'Stand with dumbbells in front of your thighs and elbows slightly bent. Raise the weights forward to shoulder height without leaning back, then lower them slowly.',
  front_squat:
    'Rest the bar across the front of your shoulders with elbows high and feet shoulder width. Sit between your hips with an upright torso, then drive through your feet to stand.',
  good_morning:
    'Stand with the bar across your upper back and knees softly bent. Push your hips back while keeping your spine braced, then squeeze your glutes to return upright.',
  hack_squat:
    'Set your shoulders under the pads and feet on the sled about shoulder width. Release the stops, lower until your knees bend comfortably, then press the sled up without locking your knees.',
  half_rdl:
    'Hold the bar just below your knees with hips pushed back and back braced. Drive hips forward to stand, then hinge back to return the bar to the same mid-shin range.',
  hammer_curl:
    'Stand holding dumbbells with palms facing inward and elbows by your sides. Curl toward your shoulders without rotating your wrists, then lower slowly to straight arms.',
  high_pull:
    'Start with the bar near your thighs and hands just outside shoulder width. Extend hips and knees, then guide the bar upward with elbows high. Lower it smoothly without leaning back.',
  jefferson_curl:
    'Stand on a low platform holding a light bar at your thighs. Slowly roll down one section at a time within a comfortable range, then stack your spine back up gradually.',
  jefferson_row:
    'Sit at a cable row with a close handle and feet braced. Reach forward by letting your upper back flex, then row toward your abdomen while extending your torso gently. Return slowly.',
  jump_squat:
    'Set the bar securely across your upper back and stand with feet shoulder width. Lower into a controlled squat, drive up into a small jump, and land softly before resetting.',
  kang_squat:
    'Hold the bar across your upper back and begin with a shallow hip hinge. Bend your knees into a squat while keeping your chest lifted, stand, then hinge back to the starting position.',
  kneeling_squat:
    'Kneel on a padded surface with knees about hip width and torso upright. Squeeze your glutes to extend your hips forward, then sit your hips back toward your heels under control.',
  landmine_row:
    'Stand over the loaded end of an anchored bar and grip the handle with a hinged torso. Pull the bar toward your abdomen, then lower until your shoulder reaches forward without rounding your back.',
  leg_press:
    'Sit back against the angled sled and place feet shoulder width. Unlock the sled, lower until your knees reach a comfortable bend, then press through your feet while keeping knees softly unlocked.',
  pallof_press:
    'Stand side-on to a chest-height cable and hold the handle at your sternum. Press your hands straight out while resisting rotation, pause, then bring them back to your chest.',
  panda_pull:
    'Start over the bar with a wide snatch grip and hips hinged. Pull the bar close with leg and hip drive, then dip under slightly as it rises before lowering it safely to the floor.',
  parallel_leg_raise:
    'Support yourself on parallel bars with shoulders down and legs hanging. Raise straight legs in front as far as you can without swinging, then lower them slowly.',
  pin_press:
    'Set the safety pins just above your chest and lie beneath the bar. Press the bar from the pins to straight arms, then lower it quietly back onto the pins before each rep.',
  pin_squat:
    'Set safety pins at your chosen squat depth and position the bar across your upper back. Lower onto the pins with control, pause without relaxing, then drive up to stand.',
  pull_through:
    'Stand facing away from a low cable with the rope between your legs. Hinge your hips back, then squeeze your glutes to stand tall as the rope travels forward.',
  pullover:
    'Lie across or along a bench holding one dumbbell above your chest with both hands. Keep elbows softly bent as you arc the weight behind your head, then bring it back over your chest.',
  pushdown:
    'Stand at a high cable holding the straight bar with elbows tucked by your sides. Press the bar down by straightening your elbows, then return until your forearms are just above parallel.',
  reverse_bow_press:
    'Lie on a flat bench and grip the inverted cambered bar above your chest. Lower toward mid-chest with elbows controlled, then press up while keeping your shoulders planted.',
  seated_good_morning:
    'Sit near the front of a bench with the bar across your upper back and feet planted. Hinge forward from the hips with a braced spine, then squeeze your glutes to sit upright.',
  seated_palms_up_wrist_curl:
    'Sit with forearms supported on your thighs and palms facing up around the bar. Curl your wrists upward, then lower the bar until your wrists extend comfortably.',
  seated_row:
    'Sit with chest tall and grip the machine handles. Pull elbows back toward your sides until handles reach your torso, then return slowly while keeping shoulders relaxed.',
  single_leg_rdl:
    'Hold the bar in front of your thighs and balance on one leg with a soft knee. Hinge your hips as the free leg reaches back, then return upright without twisting. Complete both sides.',
  speed_squat:
    'Set the bar across your upper back and brace in a shoulder-width stance. Descend under control to your normal depth, then stand up quickly while keeping knees tracking over feet.',
  sumo_deadlift:
    'Take a wide stance with toes turned out and grip the bar inside your knees. Brace, push the floor apart and stand with the bar close, then hinge back to lower it.',
  upright_row:
    'Stand holding dumbbells in front of your thighs with a comfortable grip. Lift them close to your body only to a pain-free height, then lower slowly without shrugging.',
} satisfies Record<keyof typeof exerciseDescriptions, string>;

export const exerciseEquipment: Partial<
  Record<keyof typeof exerciseDescriptions, keyof typeof EXERCISE_TYPE_IDS>
> = {
  calf_press_machine: 'machine',
  chest_fly_machine: 'machine',
  chest_press_machine: 'machine',
  hip_abduction_machine: 'machine',
  hip_adduction_machine: 'machine',
  incline_bench_press_smith_machine: 'machine',
  lat_pulldown_machine: 'machine',
  lateral_raise_machine: 'machine',
  leg_extension_machine: 'machine',
  lying_leg_curl_machine: 'machine',
  preacher_curl_machine: 'machine',
  cable_fly_crossovers: 'cable',
  cable_crunch: 'cable',
  lat_pulldown_close_grip_cable: 'cable',
  lateral_raise_cable: 'cable',
  seated_cable_row_wide_grip: 'cable',
  triceps_rope_pushdown_unilateral: 'cable',
  chest_supported_t_bar_row: 'machine',
  dead_hang: 'bodyweight',
  face_pull: 'cable',
  hack_squat: 'machine',
  jefferson_row: 'cable',
  kneeling_squat: 'bodyweight',
  leg_press: 'machine',
  pallof_press: 'cable',
  parallel_leg_raise: 'bodyweight',
  pull_through: 'cable',
  pushdown: 'cable',
  seated_row: 'machine',
  back_extension: 'plate',
  extended_plank: 'plate',
  bow_overhead: 'barbell',
  jump_squat: 'barbell',
  panda_pull: 'barbell',
};
