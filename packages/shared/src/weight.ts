// Tagesgewicht schwankt stark; aussagekräftig ist erst der 7-Tage-Schnitt.

export interface WeightEntry {
  day: string; // YYYY-MM-DD
  weightKg: number;
}

const DAY = 86_400_000;

/** Schnitt der letzten 7 Tage und Veränderung zur Woche davor (ab je 3 Messungen). */
export function weightTrend(weights: WeightEntry[], today: string) {
  const age = (w: WeightEntry) => Math.round((Date.parse(today) - Date.parse(w.day)) / DAY);
  const window = (from: number) => weights.filter((w) => age(w) >= from && age(w) < from + 7).map((w) => w.weightKg);
  const average = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
  const round = (n: number) => Math.round(n * 10) / 10;
  const now = window(0);
  const before = window(7);
  const current = average(now);
  const change = now.length >= 3 && before.length >= 3 ? round(current! - average(before)!) : null;
  return { average: current === null ? null : round(current), change };
}

/** Grenzen aus docs/recomposition.md: höchstens 0,5 kg Verlust pro Woche. */
export function weightAdvice(change: number | null): string {
  if (change === null) return 'Wieg dich morgens. Nach zwei Wochen siehst du den Trend.';
  if (change < -0.5) return 'Du verlierst schnell: iss etwas mehr, sonst leiden die Muskeln.';
  if (change > 0.4) return 'Dein Gewicht steigt: etwas weniger essen, ausser deine Kraft steigt deutlich.';
  return 'Passt. Kalorienziel so lassen.';
}
