// Tagesrating 0 bis 100 nach festen Regeln, keine KI.
import { TARGETS, WEEKLY_WORKOUTS } from './plan';

export interface DayInput {
  sleepMinutes: number | null; // null = keine Daten von der Uhr
  steps: number | null;
  proteinG: number;
  kcal: number;
  goalKcal: number;
  trained: boolean;
  trainingsLast7: number; // Trainingstage inklusive diesem Tag
  creatine: boolean;
}

export interface Rating {
  score: number;
  tip: string;
}

const part = (value: number) => Math.min(1, Math.max(0, value));

/** Was die Uhr nicht geliefert hat, zählt nicht mit. Essen, Training und Kreatin zählen immer. */
export function rateDay(d: DayInput): Rating {
  // Bis 10 % neben dem Ziel voll, ab 40 % nichts; zu wenig zählt wie zu viel.
  const off = Math.abs(d.kcal - d.goalKcal) / d.goalKcal;
  const items: [points: number, reached: number | null, tip: string][] = [
    [25, d.sleepMinutes === null ? null : part(d.sleepMinutes / TARGETS.sleepMinutes), 'Heute Abend früher ins Bett.'],
    [25, part(d.proteinG / TARGETS.proteinG), `Noch ${Math.max(0, Math.round(TARGETS.proteinG - d.proteinG))} g Protein, z. B. Quark oder Shake.`],
    [20, part((0.4 - off) / 0.3), d.kcal < d.goalKcal ? 'Iss genug: du bist noch unter deinem Kalorienziel.' : 'Über dem Kalorienziel: morgen etwas leichter.'],
    [15, d.steps === null ? null : part(d.steps / TARGETS.steps), 'Ein Spaziergang bringt dir Schritte.'],
    [10, d.trained || d.trainingsLast7 >= WEEKLY_WORKOUTS ? 1 : 0, 'Zeit für etwas Sport.'],
    [5, d.creatine ? 1 : 0, 'Kreatin nicht vergessen.'],
  ];
  const known = items.filter((i): i is [number, number, string] => i[1] !== null);
  const possible = known.reduce((sum, [points]) => sum + points, 0);
  const earned = known.reduce((sum, [points, reached]) => sum + points * reached, 0);
  const score = Math.round((earned / possible) * 100);
  // Der Tipp gilt dem Punkt, bei dem am meisten fehlt.
  const [points, reached, tip] = [...known].sort((a, b) => b[0] * (1 - b[1]) - a[0] * (1 - a[1]))[0];
  return { score, tip: points * (1 - reached) < 1 ? 'Starker Tag. Genau so weiter.' : tip };
}
