/** Eine Aktivität aus Intervals.icu. */
export interface Activity {
  id: string;
  date: string; // YYYY-MM-DD, Ortszeit
  type: string;
  name: string;
  durationMinutes: number | null;
  distanceKm: number | null;
  calories: number | null;
  avgHr: number | null;
  trainingLoad: number | null;
}

/** Letzte bekannte Werte aus Intervals.icu. `null` = nicht vorhanden. */
export interface IntervalsOverview {
  day: string | null; // Tag der Wellness-Werte
  steps: number | null;
  sleepMinutes: number | null;
  sleepScore: number | null;
  restingHr: number | null;
  hrvMs: number | null;
  fitness: number | null; // CTL
  fatigue: number | null; // ATL
  weightKg: number | null;
  vo2max: number | null;
  activities: Activity[]; // neueste zuerst
}

/** Werte eines Tages für Verlaufsgrafiken. */
export interface DayMetrics {
  day: string;
  steps: number | null;
  sleepMinutes: number | null;
  restingHr: number | null;
  hrvMs: number | null;
}
