import { baseKcal, goalKcal, type Learned } from '@lifeos/shared';
import { useActivities, useApi, useGarminSync, useIntervals } from '@/hooks/use-intervals';
import { today } from '@/hooks/use-plan';

/** Aus den eigenen Daten gelernter Verbrauch; `data.base` ist `null`, solange zu wenig erfasst ist. */
export const useLearned = () => useApi<Learned>(`/api/plan/energy?day=${today()}`).data;

/** Verbrauch und Kalorienziel für heute, inklusive der Garmin-Trainings. */
export function useEnergy() {
  const synced = useGarminSync();
  const weightKg = useIntervals(synced).data?.weightKg ?? null;
  const activities = useActivities(synced).data ?? [];
  const trainings = activities.filter((a) => a.date === today());
  const sport = trainings.reduce((sum, a) => sum + (a.calories ?? 0), 0);
  const learned = useLearned();
  const base = learned?.base ?? baseKcal(weightKg);
  return { synced, weightKg, activities, trainings, sport, learned, base, goal: goalKcal(weightKg, sport, learned?.base) };
}
