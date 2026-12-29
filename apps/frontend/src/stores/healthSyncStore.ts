import { create } from 'zustand';
import type { SyncProgress } from '@/data/local/health/syncService';
import type { SourceId, SourceState } from '@/lib/health/sources/types';
import { useHealthSettingsStore } from './healthSettingsStore';
// A sync can outlive the screen that started it. Only the progress bar
// subscribes to window updates, so charts don't rerender on every page.
export const useHealthSync = create<{
  activeId: SourceId | null;
  states: ReadonlyMap<SourceId, SourceState>;
  busy: boolean;
  progress: SyncProgress | null;
}>(() => ({
  activeId: null,
  states: new Map(),
  busy: false,
  progress: null,
}));

export function updateConnection(
  id: SourceId,
  kind: 'connected' | 'disconnected',
) {
  useHealthSync.setState(current => ({
    activeId: id,
    states: new Map(current.states).set(id, { kind }),
  }));
  useHealthSettingsStore.getState().setSourceConnected(kind === 'connected');
}

export function beginOperation() {
  if (useHealthSync.getState().busy) return false;
  useHealthSync.setState({ busy: true, progress: null });
  return true;
}

export function endOperation() {
  useHealthSync.setState({ busy: false, progress: null });
}
