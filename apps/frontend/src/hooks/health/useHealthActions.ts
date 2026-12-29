import { useCallback, useState } from 'react';

import {
  useHealthSync,
  beginOperation,
  endOperation,
  updateConnection,
} from '@/stores/healthSyncStore';
import { healthSources } from '@/data/local/health/source';
import { syncHealthData } from '@/data/local/health/syncService';
import { AuthError } from '@/lib/health/sources/errors';
import type { SourceId, HealthSource } from '@/lib/health/sources/types';
import { useHealthSettingsStore } from '@/stores/healthSettingsStore';

export function useHealthActions(source: HealthSource) {
  const activeId = source.descriptor.id;
  const setLastSyncedAt = useHealthSettingsStore(
    store => store.setLastSyncedAt,
  );

  const [error, setError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);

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

  return { error, needsReauth, connect, connectSource, disconnect, sync };
}
