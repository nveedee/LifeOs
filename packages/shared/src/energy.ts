// Schätzung des Tagesverbrauchs. Garmins Tageswert liefert Intervals.icu nicht.

/** Mann, 19 Jahre, 1,79 m. Das Gewicht kommt aus der letzten Messung. */
const BODY = { heightCm: 179, age: 19, weightKg: 73 };
/** Grundumsatz mal Alltag ohne Sport (Sitzen, Gehen, Verdauen). */
const EVERYDAY = 1.35;

/** Verbrauch ohne Training, nach Mifflin-St Jeor. */
export function baseKcal(weightKg: number | null): number {
  const bmr = 10 * (weightKg ?? BODY.weightKg) + 6.25 * BODY.heightCm - 5 * BODY.age + 5;
  return Math.round((bmr * EVERYDAY) / 10) * 10;
}
