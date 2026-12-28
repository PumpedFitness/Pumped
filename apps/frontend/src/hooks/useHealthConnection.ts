import { useCallback, useEffect, useMemo, useState } from 'react';

import { create } from 'zustand';
import { healthSources } from '@/data/local/health/source';
import {
  syncHealthData,
  type SyncProgress,
} from '@/data/local/health/syncService';
import { AuthError } from '@/lib/health/sources/errors';
import type {
  SourceId,
  SourceState,
  HealthSource,
} from '@/lib/health/sources/types';
import { useHealthSettingsStore } from '@/stores/healthSettingsStore';

/** Eine Quelle, so weit die Oberfläche sie kennen muss. */
export type HealthSourceEntry = {
  readonly id: SourceId;
  readonly name: string;
  readonly detail: string;
  /** `null`, solange der Zustand noch geladen wird. */
  readonly state: SourceState | null;
  readonly isActive: boolean;
  /**
   * Ob die vorhandene Historie dieser Quelle gehört.
   *
   * `false` heißt: Ein Wechsel hierher räumt die Rohschicht. Die Warnung gehört
   * vor die Anmeldung, nicht danach.
   */
  readonly ownsHistory: boolean;
};

export type HealthConnection = {
  readonly state: SourceState | null;
  readonly isConnected: boolean;
  readonly isBusy: boolean;
  /** Klartext für die UI. `null`, solange nichts schiefging. */
  readonly error: string | null;
  /** Anmeldung abgelaufen — hier hilft nur ein erneutes Verbinden. */
  readonly needsReauth: boolean;
  readonly sourceName: string;
  /** Alle Quellen der App, in Anzeigereihenfolge. */
  readonly sources: readonly HealthSourceEntry[];
  /** Epoch-Millisekunden des letzten erfolgreichen Ladens, `null` wenn nie. */
  readonly lastSyncedAt: number | null;
  readonly connect: () => Promise<boolean>;
  /** Wie `connect`, aber für eine andere als die aktive Quelle. */
  readonly connectSource: (id: SourceId) => Promise<boolean>;
  readonly disconnect: () => Promise<void>;
  readonly sync: () => Promise<boolean>;
};

/**
 * Verbindung zur aktiven Gesundheitsquelle.
 *
 * `connect` meldet an **und** holt gleich die Historie: Ein Consent, nach dem
 * der Screen leer bleibt, sieht aus wie ein Fehlschlag. `disconnect` trennt nur
 * die Verbindung — die Rohdaten bleiben, damit ein versehentliches Trennen nicht
 * die Historie kostet. Geräumt wird erst beim Wechsel auf eine andere Quelle,
 * und das besorgt die Registry beim `activate`.
 */
/**
 * Der Zustand **aller** Quellen auf einmal.
 *
 * Die Einstellungen zeigen jede Quelle mit ihrer eigenen Zeile, und eine, die es
 * auf diesem Gerät nicht gibt, soll ihren Grund nennen können statt bloß
 * ausgegraut dazustehen. Eine fehlgeschlagene Prüfung ist kein Widerruf.
 */
async function readAllStates() {
  const states = new Map<SourceId, SourceState>();
  await Promise.all(
    healthSources.all.map(async entry => {
      try {
        states.set(entry.descriptor.id, await entry.getState());
      } catch (error) {
        states.set(entry.descriptor.id, {
          kind: 'unavailable',
          reason: error instanceof Error ? error.message : String(error),
        });
      }
    }),
  );
  return states;
}

function describeSources(
  states: ReadonlyMap<SourceId, SourceState>,
  activeId: SourceId,
): HealthSourceEntry[] {
  return healthSources.all.map(entry => ({
    id: entry.descriptor.id,
    name: entry.descriptor.name,
    detail: entry.descriptor.detail,
    state: states.get(entry.descriptor.id) ?? null,
    isActive: entry.descriptor.id === activeId,
    ownsHistory: healthSources.owns(entry),
  }));
}

// A sync can outlive the screen that started it. Only the progress bar
// subscribes to window updates, so charts don't rerender on every page.
export const useHealthSync = create<{
  activeId: SourceId;
  states: ReadonlyMap<SourceId, SourceState>;
  busy: boolean;
  progress: SyncProgress | null;
}>(() => ({
  activeId: healthSources.active.descriptor.id,
  states: new Map(),
  busy: false,
  progress: null,
}));

function updateConnection(id: SourceId, kind: 'connected' | 'disconnected') {
  useHealthSync.setState(current => ({
    activeId: id,
    states: new Map(current.states).set(id, { kind }),
  }));
  useHealthSettingsStore.getState().setSourceConnected(kind === 'connected');
}

function beginOperation() {
  if (useHealthSync.getState().busy) return false;
  useHealthSync.setState({ busy: true, progress: null });
  return true;
}

function endOperation() {
  useHealthSync.setState({ busy: false, progress: null });
}

export function useHealthConnection(): HealthConnection {
  const setSourceConnected = useHealthSettingsStore(
    store => store.setSourceConnected,
  );
  const lastSyncedAt = useHealthSettingsStore(store => store.lastSyncedAt);
  const setLastSyncedAt = useHealthSettingsStore(
    store => store.setLastSyncedAt,
  );

  const activeId = useHealthSync(store => store.activeId);
  const states = useHealthSync(store => store.states);
  const isBusy = useHealthSync(state => state.busy);
  const [error, setError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);

  const source =
    healthSources.all.find(entry => entry.descriptor.id === activeId) ??
    healthSources.active;
  const state = states.get(activeId) ?? null;

  useEffect(() => {
    const snapshot = useHealthSync.getState();
    if (snapshot.busy) return;
    let active = true;

    void readAllStates().then(next => {
      // A newer connection or a user-initiated disconnect supersedes this read.
      const current = useHealthSync.getState();
      if (!active || current.busy || current.states !== snapshot.states) return;
      useHealthSync.setState({ states: next });
      const kind = next.get(activeId)?.kind;
      if (kind === 'connected' || kind === 'disconnected') {
        setSourceConnected(kind === 'connected');
      }
    });

    return () => {
      active = false;
    };
  }, [activeId, setSourceConnected]);

  const runSync = useCallback(
    async (target: HealthSource): Promise<boolean> => {
      const result = await syncHealthData({
        source: target,
        onProgress: progress => useHealthSync.setState({ progress }),
      });

      if (result.needsReauth) {
        setNeedsReauth(true);
        setError(result.abortedBy);
        updateConnection(target.descriptor.id, 'disconnected');
        return false;
      }

      const failed = result.outcomes.filter(
        outcome => outcome.status === 'failed',
      );
      // Ein Teilausfall ist kein Fehlschlag: Die übrigen Metriken sind da, und
      // der Score rechnet mit weniger Termen weiter. Sichtbar bleibt es trotzdem.
      setError(failed.length === 0 ? null : failed[0].error);
      // Auch nach einem Teilausfall: Es **wurde** nachgesehen, und genau das sagt
      // die Zeile im Kopf aus. Nur der Abbruch mangels Anmeldung zählt nicht.
      setLastSyncedAt(Date.now());
      return true;
    },
    [setLastSyncedAt],
  );

  const connectSource = useCallback(
    async (id: SourceId): Promise<boolean> => {
      const target = healthSources.all.find(
        entry => entry.descriptor.id === id,
      );
      if (target === undefined) return false;

      if (!beginOperation()) return false;
      setError(null);
      setNeedsReauth(false);
      try {
        await target.connect();
        // Erst **nach** der Anmeldung: `activate` räumt die Rohschicht, wenn sie
        // einer anderen Quelle gehört. Wer vorher räumt und dann am Consent
        // scheitert, steht ohne Daten und ohne Verbindung da.
        await healthSources.activate(target);
        updateConnection(id, 'connected');
        return await runSync(target);
      } catch (caught) {
        // Ein Abbruch ist keine Störung — der Nutzer hat sich entschieden.
        if (caught instanceof AuthError && caught.kind === 'cancelled') {
          return false;
        }
        setError(caught instanceof Error ? caught.message : String(caught));
        return false;
      } finally {
        endOperation();
      }
    },
    [runSync],
  );

  const connect = useCallback(
    () => connectSource(activeId),
    [connectSource, activeId],
  );

  const disconnect = useCallback(async () => {
    if (!beginOperation()) return;
    try {
      await source.disconnect();
      updateConnection(source.descriptor.id, 'disconnected');
      setError(null);
      setNeedsReauth(false);
    } finally {
      endOperation();
    }
  }, [source]);

  const sync = useCallback(async (): Promise<boolean> => {
    if (!beginOperation()) return false;
    try {
      setError(null);
      return await runSync(source);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
      return false;
    } finally {
      endOperation();
    }
  }, [runSync, source]);

  const sources = useMemo(
    () => describeSources(states, activeId),
    [activeId, states],
  );

  return {
    state,
    isConnected: state?.kind === 'connected',
    isBusy,
    error,
    needsReauth,
    sourceName: source.descriptor.name,
    sources,
    lastSyncedAt,
    connect,
    connectSource,
    disconnect,
    sync,
  };
}
