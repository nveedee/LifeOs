// Trainingsplan aus docs/recomposition.md.

export type WorkoutId = 'push' | 'pull' | 'legs';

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

export const WORKOUTS: Record<WorkoutId, { title: string; focus: string; exercises: Exercise[] }> = {
  push: {
    title: 'Push',
    focus: 'Brust, Schultern, Trizeps',
    exercises: [
      ex('chestpress', 'Brustpresse', [6, 10]),
      ex('incline', 'Schrägbankdrücken (Kurzhanteln)', [8, 12]),
      ex('ohp', 'Schulterpresse', [6, 10]),
      ex('butterfly', 'Butterfly', [10, 15], false),
      ex('lateral', 'Seitheben', [12, 20]),
      ex('triceps', 'Trizeps am Kabel', [10, 15], false),
    ],
  },
  pull: {
    title: 'Pull',
    focus: 'Rücken, Bizeps, Bauch',
    exercises: [
      ex('pulldown', 'Klimmzug oder Latzug', [8, 12]),
      ex('cablerow', 'Rudern am Kabel', [8, 12]),
      ex('dbrow', 'Einarmiges Rudern (Kurzhantel)', [8, 12]),
      ex('biceps', 'Bizepscurls', [10, 15], false),
      ex('abs', 'Bauchmaschine', [10, 15], false),
      ex('legraise', 'Beinheben', [8, 15], false, false),
    ],
  },
  legs: {
    title: 'Beine',
    focus: 'Beine und Gesäss',
    exercises: [
      ex('legpress', 'Beinpresse', [6, 10]),
      ex('rdl', 'Rumänisches Kreuzheben (Kurzhanteln)', [8, 10]),
      ex('legext', 'Beinstrecker', [10, 15], false),
      ex('legcurl', 'Beinbeuger (liegend)', [10, 15]),
      ex('abductor', 'Abduktoren (nach aussen)', [12, 20], false),
      ex('adductor', 'Adduktoren (nach innen)', [12, 20], false),
      ex('calves', 'Wadenheben', [10, 15], false),
    ],
  },
};

/** Index = Date.getDay() (0 = Sonntag). Sport geht an jedem Tag, fest ist nur das Unihockey. */
export const WEEK: { label: string; hockey?: boolean }[] = [
  { label: 'Sport oder frei' },
  { label: 'Sport oder frei' },
  { label: 'Sport oder frei' },
  { label: 'Unihockey 18:45–20:15', hockey: true },
  { label: 'Sport oder frei' },
  { label: 'Unihockey 18:45–20:15', hockey: true },
  { label: 'Sport oder frei' },
];

export const WEEKLY_WORKOUTS = 3;

/** Heute angefangene Einheit, sonst die, die am längsten her ist. */
export function nextWorkout(today: SetEntry[], last: SetEntry[]): WorkoutId {
  const ids = Object.keys(WORKOUTS) as WorkoutId[];
  const of = (id: WorkoutId, sets: SetEntry[]) => sets.filter((s) => WORKOUTS[id].exercises.some((e) => e.id === s.exercise));
  const started = [...ids].sort((a, b) => of(b, today).length - of(a, today).length)[0];
  if (of(started, today).length) return started;
  const lastDay = (id: WorkoutId) => of(id, last).reduce((max, s) => (s.day && s.day > max ? s.day : max), '');
  return [...ids].sort((a, b) => lastDay(a).localeCompare(lastDay(b)))[0];
}

export const PLAN_START = '2026-12-14'; // Montag der ersten Woche
export const TARGETS = { proteinG: 140, steps: 8000, sleepMinutes: 8 * 60 };

export function planWeek(date: Date): number {
  const [y, m, d] = PLAN_START.split('-').map(Number);
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((today - Date.UTC(y, m - 1, d)) / 86_400_000);
  return Math.max(1, Math.floor(days / 7) + 1);
}

export function setsFor(exercise: Exercise, week: number): number {
  if (week <= 2) return 2;
  return week >= 6 && exercise.main ? 4 : 3;
}

export const reserveFor = (week: number) => (week <= 2 ? '3 Wiederholungen Reserve' : '1 bis 3 Wiederholungen Reserve');

export interface SetEntry {
  exercise: string;
  setNo: number;
  weightKg: number | null;
  reps: number;
  day?: string; // YYYY-MM-DD, von der API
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
  weights: { day: string; weightKg: number }[]; // letzte 30 Tage, älteste zuerst
  body: { day: string; waistCm: number | null; weightKg: number | null }[]; // neueste zuerst
}
