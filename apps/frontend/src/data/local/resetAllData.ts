// Wipes every user-owned table. The only sanctioned full-database write
// outside useRepository and the workout data functions.

import { workoutDraft } from './schema/workoutDraft';
import { db } from './database';
import { notifyTableChanged } from './tableVersions';
import { seedExerciseCatalog } from './seed/exerciseCatalog';
import {
  bodyFatEntries,
  bodyWeightEntries,
  exercises,
  importBatches,
  periodizations,
  performedSets,
  scheduleSlots,
  schedules,
  userProfile,
  workoutSessions,
  workoutTemplateExercises,
  workoutTemplateSets,
  workoutTemplates,
} from './schema';

export function resetAllData(): void {
  // FK-safe order: children before parents.
  db.delete(workoutDraft).run();
  db.delete(performedSets).run();
  db.delete(workoutSessions).run();
  db.delete(scheduleSlots).run();
  db.delete(schedules).run();
  db.delete(periodizations).run();
  db.delete(workoutTemplateSets).run();
  db.delete(workoutTemplateExercises).run();
  db.delete(workoutTemplates).run();
  db.delete(exercises).run();
  db.delete(bodyWeightEntries).run();
  db.delete(bodyFatEntries).run();
  db.delete(userProfile).run();
  db.delete(importBatches).run();

  // The starter catalog is production seed data (normally planted in
  // initDatabase) — restore it so onboarding can build a program post-reset.
  seedExerciseCatalog(db, Date.now());

  notifyTableChanged(
    performedSets,
    workoutSessions,
    scheduleSlots,
    schedules,
    periodizations,
    workoutTemplateSets,
    workoutTemplateExercises,
    workoutTemplates,
    exercises,
    bodyWeightEntries,
    bodyFatEntries,
    userProfile,
    importBatches,
  );
}
