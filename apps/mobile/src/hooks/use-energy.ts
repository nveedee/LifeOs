import { baseKcal, goalKcal } from '@lifeos/shared';
import { useActivities, useGarminSync, useIntervals } from '@/hooks/use-intervals';
import { today } from '@/hooks/use-plan';

/** Verbrauch und Kalorienziel für heute, inklusive der Garmin-Trainings. */
export function useEnergy() {
  const synced = useGarminSync();
  const weightKg = useIntervals(synced).data?.weightKg ?? null;
  const activities = useActivities(synced).data ?? [];
  const trainings = activities.filter((a) => a.date === today());
  const sport = trainings.reduce((sum, a) => sum + (a.calories ?? 0), 0);
  return { synced, weightKg, activities, trainings, sport, base: baseKcal(weightKg), goal: goalKcal(weightKg, sport) };
}
