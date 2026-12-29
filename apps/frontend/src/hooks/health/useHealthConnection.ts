import { useEffect, useMemo } from 'react';

import { useHealthSync } from '@/stores/healthSyncStore';
import { healthSources } from '@/data/local/health/source';
import { useHealthActions } from './useHealthActions';

import type { SourceId, SourceState } from '@/lib/health/sources/types';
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

export function useHealthConnection(): HealthConnection {
  const setSourceConnected = useHealthSettingsStore(
    store => store.setSourceConnected,
  );
  const lastSyncedAt = useHealthSettingsStore(store => store.lastSyncedAt);
  const activeId =
    useHealthSync(store => store.activeId) ??
    healthSources.active.descriptor.id;
  const states = useHealthSync(store => store.states);
  const isBusy = useHealthSync(state => state.busy);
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

  const actions = useHealthActions(source);
  const sources = useMemo(
    () => describeSources(states, activeId),
    [activeId, states],
  );

  return {
    state,
    isConnected: state?.kind === 'connected',
    isBusy,
    ...actions,
    sourceName: source.descriptor.name,
    sources,
    lastSyncedAt,
  };
}
