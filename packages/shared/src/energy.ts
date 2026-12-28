// Schätzung des Tagesverbrauchs. Garmins Tageswert liefert Intervals.icu nicht.

/** Mann, 19 Jahre, 1,79 m. Das Gewicht kommt aus der letzten Messung. */
const BODY = { heightCm: 179, age: 19, weightKg: 73 };
/** Grundumsatz mal Alltag ohne Sport (Sitzen, Gehen, Verdauen). */
const EVERYDAY = 1.35;

/** Kleines Defizit: schlanker werden und trotzdem Muskeln aufbauen (docs/recomposition.md). */
const DEFICIT = 250;

/** `learnedBase` = aus den eigenen Daten gelernter Verbrauch ohne Sport; sonst gilt die Formel. */
export const goalKcal = (weightKg: number | null, sportKcal: number, learnedBase: number | null = null) =>
  (learnedBase ?? baseKcal(weightKg)) + sportKcal - DEFICIT;

/**
 * Tagesmengen zum Kalorienziel: 30 % der Energie aus Fett, Kohlenhydrate füllen den Rest.
 * Zugesetzter Zucker: höchstens 10 % der Energie (WHO), noch besser unter 5 %.
 */
export function macroGoals(kcal: number, protein: number) {
  const fat = Math.round((kcal * 0.3) / 9);
  return { kcal, protein, fat, carbs: Math.round((kcal - protein * 4 - fat * 9) / 4), sugar: Math.round((kcal * 0.1) / 4) };
}

/** Verbrauch ohne Training, nach Mifflin-St Jeor. */
export function baseKcal(weightKg: number | null): number {
  const bmr = 10 * (weightKg ?? BODY.weightKg) + 6.25 * BODY.heightCm - 5 * BODY.age + 5;
  return Math.round((bmr * EVERYDAY) / 10) * 10;
}
