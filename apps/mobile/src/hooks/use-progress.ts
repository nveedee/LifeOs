import type { Progress } from '@lifeos/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { today } from '@/hooks/use-plan';
import { api } from '@/lib/api';
import { useRefreshVersion } from '@/lib/refresh';

export function useProgress() {
  const [data, setData] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useRefreshVersion();
  useFocusEffect(
    useCallback(() => {
      api(`/api/plan/progress?day=${today()}`)
        .then((res) => {
          if (!res.ok) throw new Error();
          return res.json();
        })
        .then((next) => {
          setData(next);
          setError(null);
        })
        .catch(() => setError('Keine Verbindung zur API'));
    }, [refresh]),
  );

  return { data, error };
}
