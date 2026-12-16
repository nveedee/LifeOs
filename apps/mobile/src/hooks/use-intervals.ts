import type { Activity, DayMetrics, IntervalsOverview } from '@lifeos/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { api } from '@/lib/api';

function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    }, [path]),
  );

  return { data, error };
}

export const useIntervals = () => useApi<IntervalsOverview>('/api/intervals/today');
export const useActivities = () => useApi<Activity[]>('/api/intervals/activities');
export const useHistory = (days = 14) => useApi<DayMetrics[]>(`/api/intervals/history?days=${days}`);
