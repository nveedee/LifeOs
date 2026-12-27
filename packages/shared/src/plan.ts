// Trainingsplan aus docs/recomposition.md.

export type WorkoutId = 'A' | 'B' | 'C';

export interface Exercise {
  id: string;
  name: string;
  reps: [number, number]; // Zielbereich (bei Plank Sekunden)
  main: boolean; // ab Woche 6 vier Sätze
  weighted: boolean;
  unit?: 's';
}

const ex = (id: string, name: string, reps: [number, number], main = true, weighted = true): Exercise => ({
  id,
  name,
  reps,
  main,
  weighted,
});

export const WORKOUTS: Record<WorkoutId, { day: string; focus: string; exercises: Exercise[] }> = {
  A: {
    day: 'Montag',
    focus: 'Beine schwer',
    exercises: [
      ex('legpress', 'Beinpresse', [6, 10]),
      ex('chestpress', 'Brustpresse', [6, 10]),
      ex('cablerow', 'Rudern am Kabel', [8, 12]),
      ex('legcurl', 'Beinbeuger (liegend)', [10, 15]),
      ex('lateral', 'Seitheben', [12, 20]),
      ex('abs', 'Bauchmaschine', [10, 15], false),
    ],
  },
  B: {
    day: 'Donnerstag',
    focus: 'Oberkörper, Beine leicht',
    exercises: [
      ex('rdl', 'Rumänisches Kreuzheben (Kurzhanteln)', [8, 10]),
      ex('ohp', 'Schulterpresse', [6, 10]),
      ex('pulldown', 'Klimmzug oder Latzug', [8, 12]),
      ex('dips', 'Dips oder Liegestütze', [8, 15], true, false),
      ex('legext', 'Beinstrecker (leicht)', [10, 15], false),
      ex('arms', 'Bizeps und Trizeps', [10, 15], false),
      ex('calves', 'Wadenheben (leicht)', [10, 15], false),
    ],
  },
  C: {
    day: 'Samstag',
    focus: 'Ganzkörper',
    exercises: [
      ex('hacksquat', 'Kniebeuge liegend an der Maschine', [8, 12]),
      ex('incline', 'Schrägbankdrücken (Kurzhanteln)', [8, 12]),
      ex('cablerow', 'Rudern am Kabel', [8, 12]),
      ex('butterfly', 'Butterfly', [10, 15], false),
      ex('legcurl', 'Beinbeuger (liegend)', [10, 15]),
      ex('abductor', 'Abduktoren (nach aussen)', [12, 20], false),
      ex('adductor', 'Adduktoren (nach innen)', [12, 20], false),
      ex('legraise', 'Beinheben', [8, 15], false, false),
    ],
  },
};

/** Index = Date.getDay() (0 = Sonntag). */
export const WEEK: { label: string; workout?: WorkoutId }[] = [
  { label: 'Frei oder lockerer Lauf' },
  { label: 'Ganzkörper A', workout: 'A' },
  { label: 'Frei' },
  { label: 'Unihockey 18:45–20:15' },
  { label: 'Ganzkörper B', workout: 'B' },
  { label: 'Unihockey 18:45–20:15' },
  { label: 'Ganzkörper C', workout: 'C' },
];

export const PLAN_START = '2026-12-14'; // Montag der ersten Woche
export const TARGETS = { proteinG: 140, steps: 8000, sleepMinutes: 8 * 60 };

export function planWeek(date: Date): number {
  const [y, m, d] = PLAN_START.split('-').map(Number);
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((today - Date.UTC(y, m - 1, d)) / 86_400_000);
  return Math.max(1, Math.floor(days / 7) + 1);
}

export function setsFor(exercise: Exercise, week: number): number {
  if (week <= 2 || exercise.id === 'legext' || exercise.id === 'calves') return 2;
  return week >= 6 && exercise.main ? 4 : 3;
}

export const reserveFor = (week: number) => (week <= 2 ? '3 Wiederholungen Reserve' : '1 bis 3 Wiederholungen Reserve');

export interface SetEntry {
  exercise: string;
  setNo: number;
  weightKg: number | null;
  reps: number;
}

/** Gewicht für heute: +2,5 kg, wenn letztes Mal alle Sätze das obere Ziel erreicht haben. */
export function suggestWeight(exercise: Exercise, last: SetEntry[], plannedSets: number): number | null {
  const weights = last.map((s) => s.weightKg).filter((w): w is number => w !== null);
  if (!weights.length) return null;
  const top = Math.max(...weights);
  const done = last.length >= plannedSets && last.every((s) => s.reps >= exercise.reps[1]);
  return done ? top + 2.5 : top;
}

export interface PlanState {
  sets: SetEntry[]; // vom angefragten Tag
  last: SetEntry[]; // je Übung die letzte Einheit davor
  daily: { proteinG: number; creatine: boolean };
  body: { day: string; waistCm: number | null; weightKg: number | null }[]; // neueste zuerst
}
