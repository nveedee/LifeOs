export interface CaffeineEntry {
  id: number;
  day: string; // YYYY-MM-DD
  time: string; // HH:MM
  mg: number;
  label: string;
  auto: boolean;
}

export interface CaffeineSettings {
  wakeTime: string; // HH:MM
  coffeeMg: number;
  auto: boolean;
  since: string | null;
}

export interface CaffeineState {
  settings: CaffeineSettings;
  entries: CaffeineEntry[]; // letzte 30 Tage, neueste zuerst
}

/** Übliche Mengen; der echte Gehalt schwankt je nach Zubereitung und Marke. */
// El Tony Mate, 330 ml, nach Händlerangaben: Zero 26 mg je 100 ml, normal meist 23 mg je 100 ml.
export const MATE = [
  { label: 'El Tony Mate Zero', name: 'Zero', mg: 86 },
  { label: 'El Tony Mate', name: 'Normal', mg: 76 },
] as const;

export const DRINKS = [
  { label: 'Kaffee', mg: 80 },
  { label: 'Espresso', mg: 65 },
  { label: 'Cola 330 ml', mg: 35 },
  { label: 'Schwarztee', mg: 45 },
  { label: 'Pre-Workout', mg: 200 },
];

// Koffein je 100 ml für Getränke, die man als Essen scannt. Die erste passende Regel gewinnt.
const IN_DRINKS: [RegExp, number][] = [
  [/koffeinfrei|entkoffeiniert|caffeine.?free|schoko|frosch|gummi|bonbon/i, 0],
  [/el ?tony.*zero|zero.*el ?tony/i, 26],
  [/el ?tony/i, 23],
  [/red ?bull|monster energy|energy ?drink/i, 32],
  [/\bmate\b/i, 20],
  [/\bcola\b/i, 10],
];

/** Geschätztes Koffein eines erfassten Getränks in mg (1 g zählt als 1 ml); 0 = keines. */
export function caffeineInFood(name: string, grams: number): number {
  const per100 = IN_DRINKS.find(([pattern]) => pattern.test(name))?.[1] ?? 0;
  return Math.min(600, Math.round((per100 * grams) / 100));
}

export const CAFFEINE_LIMIT_MG = 400; // EFSA-Richtwert pro Tag für gesunde Erwachsene
const HALF_LIFE_HOURS = 5; // im Mittel; individuell etwa 3 bis 7 Stunden

const hours = (day: string, time: string) => Date.parse(`${day}T${time}:00Z`) / 3_600_000;

/** Geschätztes Koffein, das zu einem Zeitpunkt noch im Körper ist. */
export function caffeineLeft(entries: Pick<CaffeineEntry, 'day' | 'time' | 'mg'>[], day: string, time: string): number {
  const now = hours(day, time);
  return Math.round(
    entries.reduce((sum, e) => {
      const age = now - hours(e.day, e.time);
      return age < 0 || age > 48 ? sum : sum + e.mg * 0.5 ** (age / HALF_LIFE_HOURS);
    }, 0),
  );
}

export const CURVE_START_HOUR = 5; // ein „Koffeintag“ läuft von 05:00 bis 05:00
export const CURVE_STEP = 15; // Minuten je Punkt

export interface CurvePoint {
  day: string;
  time: string;
  mg: number;
}

/** Verlauf über 24 Stunden; alles nach dem Jetzt-Zeitpunkt ist Prognose. */
export function caffeineCurve(entries: Pick<CaffeineEntry, 'day' | 'time' | 'mg'>[], startDay: string): CurvePoint[] {
  const start = Date.parse(`${startDay}T00:00:00Z`) + CURVE_START_HOUR * 3_600_000;
  return Array.from({ length: (24 * 60) / CURVE_STEP + 1 }, (_, i) => {
    const iso = new Date(start + i * CURVE_STEP * 60_000).toISOString();
    const day = iso.slice(0, 10);
    const time = iso.slice(11, 16);
    return { day, time, mg: caffeineLeft(entries, day, time) };
  });
}
