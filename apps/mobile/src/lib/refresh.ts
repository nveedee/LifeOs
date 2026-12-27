// „Alles neu laden“: Alle Daten-Hooks hängen an dieser Nummer und holen ihre Werte erneut, wenn sie steigt.
import { useSyncExternalStore } from 'react';
import { api } from '@/lib/api';

let version = 0;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const read = () => version;

export const useRefreshVersion = () => useSyncExternalStore(subscribe, read, read);

/** Holt zuerst die neuesten Garmin-Daten und lädt dann die offene Seite neu. */
export async function refreshAll() {
  // Ohne Verbindung zur Uhr wird trotzdem neu geladen.
  await api('/api/intervals/sync?days=3', 'POST').catch(() => {});
  version++;
  listeners.forEach((listener) => listener());
}
