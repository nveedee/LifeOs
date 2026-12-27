import type { CaffeineSettings, CaffeineState } from '@lifeos/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { today } from '@/hooks/use-plan';
import { api } from '@/lib/api';
import { useRefreshVersion } from '@/lib/refresh';

export function timeNow() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function useCaffeine() {
  const [state, setState] = useState<CaffeineState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (change?: () => Promise<Response>) => {
    try {
      if (change && !(await change()).ok) throw new Error();
      const res = await api(`/api/caffeine?day=${today()}&time=${timeNow()}`);
      if (!res.ok) throw new Error();
      setState(await res.json());
      setError(null);
      return true;
    } catch {
      setError(change ? 'Koffein nicht gespeichert' : 'Keine Verbindung zur API');
      return false;
    }
  }, []);

  const refresh = useRefreshVersion();
  useFocusEffect(
    useCallback(() => {
      run();
    }, [run, refresh]),
  );

  return {
    state,
    error,
    add: (label: string, mg: number, time = timeNow()) =>
      run(() => api('/api/caffeine', 'POST', { day: today(), time, mg, label })),
    remove: (id: number) => run(() => api(`/api/caffeine/${id}`, 'DELETE')),
    saveSettings: (s: Omit<CaffeineSettings, 'since'>) =>
      run(() => api('/api/caffeine/settings', 'PUT', { day: today(), ...s })),
  };
}
