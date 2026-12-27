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

/** Alles, was es zu einer Aktivität zu sehen gibt. */
export interface ActivityDetail extends Activity {
  startTime: string | null; // HH:MM, Ortszeit
  maxHr: number | null;
  elevationM: number | null;
  zoneSeconds: number[]; // Zeit je Pulszone, Zone 1 zuerst
  heart: number[]; // Pulsverlauf, ausgedünnt
}

/** Ein Tag im Rückblick (ohne Essen und Aktivitäten, die haben eigene Abfragen). */
export interface DayDetail {
  sets: { exercise: string; setNo: number; weightKg: number | null; reps: number }[];
  weightKg: number | null;
  proteinExtraG: number;
  creatine: boolean;
  steps: number | null;
  sleepMinutes: number | null;
  restingHr: number | null;
  hrvMs: number | null;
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
  sleepScore?: number | null;
  steps: number | null;
  sleepMinutes: number | null;
  restingHr: number | null;
  hrvMs: number | null;
}
