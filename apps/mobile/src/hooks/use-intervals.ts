import type { Activity, DayMetrics, IntervalsOverview } from '@lifeos/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { api } from '@/lib/api';
import { useRefreshVersion } from '@/lib/refresh';

export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refresh = useRefreshVersion();

  useFocusEffect(
    useCallback(() => {
      api(path)
        .then((res) => {
          if (!res.ok) throw new Error(`API-Fehler ${res.status}`);
          return res.json();
        })
        .then((next) => {
          setData(next);
          setError(null);
        })
        .catch(() => setError('Keine Verbindung zur API'));
    }, [path, refresh]),
  );

  return { data, error };
}

export const useIntervals = (version = 0) => useApi<IntervalsOverview>(`/api/intervals/today?v=${version}`);
/** `version` ändern lädt neu, z. B. nach einem Abgleich. */
export const useActivities = (version = 0) => useApi<Activity[]>(`/api/intervals/activities?v=${version}`);

let syncedAt = 0;

/** Holt beim Öffnen die neuesten Garmin-Daten, höchstens alle 5 Minuten. Zählt nach jedem Abgleich hoch. */
export function useGarminSync() {
  const [version, setVersion] = useState(0);
  const refresh = useRefreshVersion();
  useFocusEffect(
    useCallback(() => {
      if (Date.now() - syncedAt < 5 * 60_000) return;
      syncedAt = Date.now();
      api('/api/intervals/sync?days=3', 'POST')
        .then((res) => {
          if (res.ok) setVersion(syncedAt);
        })
        .catch(() => {
          syncedAt = 0;
        });
    }, [refresh]),
  );
  return version;
}
export const useHistory = (days = 14, version = 0) => useApi<DayMetrics[]>(`/api/intervals/history?days=${days}&v=${version}`);
