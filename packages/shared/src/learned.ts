// Echten Verbrauch aus den eigenen Daten lernen: gegessene Kalorien gegen den Gewichtsverlauf.
import { baseKcal } from './energy';

export const LEARN = { window: 21, foodDays: 10, weighIns: 5, weighSpan: 14 };
/** Weniger gilt als nicht vollständig erfasst und würde das Ziel zu tief drücken. */
const FULL_DAY_KCAL = 1500;
const KCAL_PER_KG = 7700; // Energie in einem Kilo Körpergewicht (Richtwert)

export interface LearnInput {
  today: string; // YYYY-MM-DD; der heutige Tag ist noch nicht fertig und zählt nicht
  food: { day: string; kcal: number }[];
  sport: { day: string; kcal: number }[];
  weights: { day: string; weightKg: number }[];
}

export interface Learned {
  /** Verbrauch ohne Sport; `null`, solange zu wenig Daten da sind. */
  base: number | null;
  /** Gesamtverbrauch pro Tag im Schnitt, inklusive Sport. */
  total: number | null;
  missingFoodDays: number;
  missingWeighIns: number;
}

const dayNumber = (day: string) => Date.parse(day) / 86_400_000;
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

export function learnEnergy({ today, food, sport, weights }: LearnInput): Learned {
  const end = dayNumber(today);
  const inWindow = (day: string) => dayNumber(day) >= end - LEARN.window && dayNumber(day) < end;
  const eaten = food.filter((f) => inWindow(f.day) && f.kcal >= FULL_DAY_KCAL);
  // Die heutige Wägung am Morgen gehört dazu.
  const weighed = weights.filter((w) => dayNumber(w.day) >= end - LEARN.window && dayNumber(w.day) <= end);
  const x = weighed.map((w) => dayNumber(w.day));
  const span = x.length ? Math.max(...x) - Math.min(...x) : 0;

  const missingFoodDays = Math.max(0, LEARN.foodDays - eaten.length);
  const missingWeighIns = Math.max(0, LEARN.weighIns - weighed.length, span < LEARN.weighSpan ? 1 : 0);
  if (missingFoodDays || missingWeighIns) return { base: null, total: null, missingFoodDays, missingWeighIns };

  // Trend als Ausgleichsgerade, damit einzelne schwere oder leichte Tage wenig ausmachen.
  const mx = mean(x);
  const my = mean(weighed.map((w) => w.weightKg));
  const perDay = weighed.reduce((sum, w, i) => sum + (x[i] - mx) * (w.weightKg - my), 0) / x.reduce((sum, v) => sum + (v - mx) ** 2, 0);

  const total = mean(eaten.map((f) => f.kcal)) - perDay * KCAL_PER_KG;
  const sportPerDay = sport.filter((s) => inWindow(s.day)).reduce((sum, s) => sum + s.kcal, 0) / LEARN.window;
  // Nie weit weg von der Formel: vergessene Einträge sollen das Ziel nicht entgleisen lassen.
  const formula = baseKcal(my);
  const base = Math.round(Math.min(formula + 500, Math.max(formula - 300, total - sportPerDay)) / 10) * 10;
  return { base, total: Math.round((base + sportPerDay) / 10) * 10, missingFoodDays, missingWeighIns };
}
