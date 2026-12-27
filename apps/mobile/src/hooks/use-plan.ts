import type { PlanState } from '@lifeos/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { api } from '@/lib/api';
import { useRefreshVersion } from '@/lib/refresh';

export function today() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function usePlan() {
  const [state, setState] = useState<PlanState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api(`/api/plan/state?day=${today()}`);
      if (!res.ok) throw new Error();
      setState(await res.json());
      setError(null);
    } catch {
      setError('Keine Verbindung zur API');
    }
  }, []);

  const refresh = useRefreshVersion();
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, refresh]),
  );

  /** Speichert und lädt den Stand neu. Gibt false zurück, wenn es nicht geklappt hat. */
  const save = useCallback(
    async (path: 'sets' | 'daily' | 'body' | 'weight', body: object, method: 'PUT' | 'DELETE' = 'PUT') => {
      try {
        const res = await api(`/api/plan/${path}`, method, { day: today(), ...body });
        if (!res.ok) throw new Error();
        setError(null);
        await load();
        return true;
      } catch {
        setError('Nicht gespeichert. Prüfe die Verbindung und deine Eingabe.');
        return false;
      }
    },
    [load],
  );

  return { state, error, save };
}
