import { ESSENTIAL_METRIC_IDS, FieldId, MetricId } from '@/lib/health/ids';
import {
  downsampleToBuckets,
  type TimedValue,
} from '@/lib/health/algorithms/downsample';
import {
  WORKOUT_BUCKET_SECONDS,
  workoutHeartRateWindow,
} from '@/lib/health/algorithms/workoutHeartRate';
import { AuthError } from '@/lib/health/sources/errors';
import type { HealthSource } from '@/lib/health/sources/types';

import {
  newestSyncedAt,
  recentNights,
  recordSync,
  writeRawBatch,
  writeMetricPages,
} from './rawStore';
import { recentWorkouts, type WorkoutWindow } from './workoutWindows';

/**
 * Wie weit ein Delta-Lauf hinter den bekannten Stand zurückgreift.
 *
 * Die Health API kennt keinen Change-Cursor; inkrementell geht nur über
 * Zeitfenster. Quellen korrigieren aber rückwirkend — Google überarbeitet
 * Schlaf noch Tage später. Wer exakt ab dem letzten bekannten Zeitpunkt liest,
 * sieht diese Korrekturen nie. Die Überlappung kostet ein paar hundert Zeilen
 * pro Lauf und ist der Grund, warum die Rohschicht Upserts macht.
 *
 * Die Fensterlogik gehört bewusst hierher und nicht in den Adapter: Dass
 * überlappend nachgefasst wird, ist eine Eigenschaft des Speichers, nicht der
 * Quelle. Die Quelle bekommt nur ein `since` gereicht.
 */
export const DELTA_OVERLAP_DAYS = 7;

export type MetricSyncOutcome =
  | {
      readonly metric: MetricId;
      readonly status: 'synced';
      readonly detail?: string;
    }
  | { readonly metric: MetricId; readonly status: 'unsupported' }
  | {
      readonly metric: MetricId;
      readonly status: 'failed';
      readonly error: string;
    };

export type SyncResult = {
  readonly outcomes: readonly MetricSyncOutcome[];
  /** Gesetzt, wenn der Lauf abgebrochen wurde, statt Metriken zu überspringen. */
  readonly abortedBy: string | null;
  readonly needsReauth: boolean;
};

export type SyncProgress = {
  readonly metric: MetricId;
  readonly phase: 'metric' | 'nights' | 'workouts';
  readonly index: number;
  readonly total: number;
  readonly fraction: number;
};

type Report = (completed: number, total: number) => void;

export type SyncOptions = {
  readonly source: HealthSource;
  readonly metrics?: readonly MetricId[];
  readonly now?: Date;
  readonly onProgress?: (progress: SyncProgress) => void;
};

async function syncMetric(
  source: HealthSource,
  metric: MetricId,
  now: Date,
  report: Report,
) {
  let newest: Date | null = null;
  await writeMetricPages(write =>
    source.load(
      metric,
      { from: sinceFor(metric), to: null },
      batch => {
        write(batch);
        if (batch.newest && (!newest || batch.newest > newest))
          newest = batch.newest;
        return Promise.resolve();
      },
      report,
    ),
  );
  recordSync(metric, newest, now);
}

/**
 * Holt alle Metriken einer Quelle in die Rohschicht.
 *
 * Ein Fehler an einer Metrik beendet den Lauf **nicht** — eine Quelle, der ein
 * einzelner Scope fehlt, soll die übrigen vier Größen trotzdem liefern. Nur
 * eine abgelaufene Anmeldung bricht ab: Danach schlägt ohnehin jeder weitere
 * Request fehl, und der Nutzer muss handeln.
 */
export async function syncHealthData(
  options: SyncOptions,
): Promise<SyncResult> {
  const now = options.now ?? new Date();
  const metrics = options.metrics ?? ESSENTIAL_METRIC_IDS;
  const outcomes: MetricSyncOutcome[] = [];

  const heartRate = options.source.metrics.has(MetricId.heartRate);
  const total =
    metrics.filter(metric => options.source.metrics.has(metric)).length +
    (heartRate ? 2 : 0);
  let next = 0;
  const begin = (metric: MetricId, phase: SyncProgress['phase']): Report => {
    const index = next++;
    const report: Report = (done, count) =>
      options.onProgress?.({
        metric,
        phase,
        index,
        total,
        fraction: (index + done / count) / total,
      });
    report(0, 1);
    return report;
  };

  for (const metric of metrics) {
    if (!options.source.metrics.has(metric)) {
      // Kein Fehlerfall: eine Quelle mit weniger Metriken ist eine Quelle mit
      // weniger Termen.
      outcomes.push({ metric, status: 'unsupported' });
      continue;
    }

    try {
      await syncMetric(options.source, metric, now, begin(metric, 'metric'));
      outcomes.push({ metric, status: 'synced' });
    } catch (error) {
      if (error instanceof AuthError && error.kind === 'needs_reauth') {
        return { outcomes, abortedBy: error.message, needsReauth: true };
      }
      outcomes.push({
        metric,
        status: 'failed',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // Erst nach dem Schlaf: Die Nachtfenster stehen erst fest, wenn die Sessions
  // geschrieben sind.
  if (heartRate) {
    try {
      const nights = await syncNightHeartRate(
        options.source,
        now,
        begin(MetricId.heartRate, 'nights'),
      );
      const workouts = await syncRecentWorkoutHeartRate(
        options.source,
        now,
        begin(MetricId.heartRate, 'workouts'),
      );
      outcomes.push({
        metric: MetricId.heartRate,
        status: 'synced',
        detail: `${nights}; ${workouts}`,
      });
    } catch (error) {
      if (error instanceof AuthError && error.kind === 'needs_reauth') {
        return { outcomes, abortedBy: error.message, needsReauth: true };
      }
      outcomes.push({
        metric: MetricId.heartRate,
        status: 'failed',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return { outcomes, abortedBy: null, needsReauth: false };
}

/**
 * Wie weit zurück Workouts beim Sync ihre Herzfrequenz bekommen.
 *
 * Die Uhr synchronisiert oft erst Stunden nach dem Training; ein paar Tage
 * fangen das ab. Ältere Workouts holt die Detailansicht bei Bedarf nach.
 */
const RECENT_WORKOUT_DAYS = 3;

async function syncRecentWorkoutHeartRate(
  source: HealthSource,
  now: Date,
  report: Report,
): Promise<string> {
  const workouts = recentWorkouts(RECENT_WORKOUT_DAYS, now);
  let written = 0;
  if (!workouts.length) report(1, 1);
  for (const [index, workout] of workouts.entries()) {
    written += await syncWorkoutHeartRate(source, workout);
    report(index + 1, workouts.length);
  }
  return `${workouts.length} workouts, ${written} points`;
}

/**
 * Holt die Herzfrequenz für das Fenster **eines** Workouts.
 *
 * Feiner verdichtet als eine Nacht: Ein Satz dauert vierzig Sekunden, ein
 * Fünf-Minuten-Eimer schluckte ihn ganz. Fünf Sekunden ergeben für eine Stunde
 * rund 800 Zeilen. Gibt die Zahl der geschriebenen Punkte zurück.
 */
export async function syncWorkoutHeartRate(
  source: HealthSource,
  workout: WorkoutWindow,
): Promise<number> {
  const { from, to } = workoutHeartRateWindow(
    workout.startedAt,
    workout.endedAt,
  );
  const samples: TimedValue[] = [];
  await source.load(
    MetricId.heartRate,
    { from: new Date(from * 1000), to: new Date(to * 1000) },
    batch => {
      for (const row of batch.samples) {
        samples.push({ ts: row.ts, value: row.value });
      }
      return Promise.resolve();
    },
  );

  const buckets = downsampleToBuckets(samples, WORKOUT_BUCKET_SECONDS);
  if (buckets.length === 0) return 0;

  const tzOffsetSeconds = -new Date(workout.startedAt).getTimezoneOffset() * 60;
  writeRawBatch({
    samples: buckets.map(bucket => ({
      metric: MetricId.heartRate,
      ts: bucket.ts,
      field: FieldId.value,
      tzOffsetSeconds,
      value: bucket.value,
    })),
    daily: [],
    sessions: [],
    newest: null,
  });
  return buckets.length;
}

/**
 * Wie viele der jüngsten Nächte eine Herzfrequenzkurve bekommen.
 *
 * Jede Nacht kostet einen eigenen Request — das Fenster ist die Session, nicht
 * der Tag. Für den Schlaf-Screen zählt die letzte Nacht; ein paar mehr geben
 * Spielraum für Nachträge, ohne dass ein erster Sync zwanzig Requests
 * abschickt.
 */
const HEART_RATE_NIGHTS = 5;

/**
 * Holt die Herzfrequenz **nur für die Schlaffenster** und verdichtet sie.
 *
 * Der Drei-Sekunden-Takt macht aus einer Nacht rund 10.800 Punkte. Roh
 * gespeichert wären sechzig Nächte über 600.000 Zeilen — für eine Kurve, die
 * mit 110 Werten identisch aussieht. Verdichtet wird **hier** und nicht im
 * Adapter: Welche Auflösung wir aufheben, ist eine Eigenschaft unserer Ablage,
 * nicht von Google.
 */
async function syncNightHeartRate(
  source: HealthSource,
  now: Date,
  report: Report,
): Promise<string> {
  const nights = recentNights(HEART_RATE_NIGHTS);
  let written = 0;

  if (!nights.length) report(1, 1);
  for (const [index, night] of nights.entries()) {
    const samples: TimedValue[] = [];
    await source.load(
      MetricId.heartRate,
      {
        from: new Date(night.startTs * 1000),
        to: new Date(night.endTs * 1000),
      },
      batch => {
        for (const row of batch.samples) {
          samples.push({ ts: row.ts, value: row.value });
        }
        return Promise.resolve();
      },
    );

    report(index + 1, nights.length);
    const buckets = downsampleToBuckets(samples);
    if (buckets.length === 0) continue;

    writeRawBatch({
      samples: buckets.map(bucket => ({
        metric: MetricId.heartRate,
        ts: bucket.ts,
        field: FieldId.value,
        tzOffsetSeconds: night.tzOffsetSeconds,
        value: bucket.value,
      })),
      daily: [],
      sessions: [],
      newest: null,
    });
    written += buckets.length;
  }

  recordSync(MetricId.heartRate, now, now);
  return `${nights.length} nights, ${written} points`;
}

/** `null` heißt volle Historie — beim ersten Lauf einer Metrik. */
function sinceFor(metric: MetricId): Date | null {
  const newest = newestSyncedAt(metric);
  if (newest === null || newest.getTime() === 0) return null;
  return new Date(newest.getTime() - DELTA_OVERLAP_DAYS * 24 * 60 * 60 * 1000);
}
