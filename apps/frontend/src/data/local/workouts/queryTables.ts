import {
  workoutSessions,
  performedSets,
  setTypeFields,
  healthRawSample,
} from '../schema';

export const sessionTables = [workoutSessions, performedSets] as const;
export const historyTables = [...sessionTables, setTypeFields] as const;
export const heartRateTables = [workoutSessions, healthRawSample] as const;
