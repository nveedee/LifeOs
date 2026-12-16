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

export interface SleepGroup {
  nights: number;
  minutes: number | null; // Durchschnitt
}

const nextDay = (day: string) => new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10);

/** Schlaf der folgenden Nacht, getrennt nach Tagen mit und ohne spätes Koffein (ab 14 Uhr). */
export function sleepByCaffeine(
  entries: CaffeineEntry[],
  nights: { day: string; sleepMinutes: number | null }[], // Nacht, die am Morgen von `day` endet
  since: string,
  today: string,
): { late: SleepGroup; early: SleepGroup } {
  const sleep = new Map(nights.map((n) => [n.day, n.sleepMinutes]));
  const groups = { late: [] as number[], early: [] as number[] };
  for (let day = since; day < today; day = nextDay(day)) {
    const minutes = sleep.get(nextDay(day));
    if (minutes == null) continue;
    groups[entries.some((e) => e.day === day && e.time >= '14:00') ? 'late' : 'early'].push(minutes);
  }
  const summary = (list: number[]): SleepGroup => ({
    nights: list.length,
    minutes: list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null,
  });
  return { late: summary(groups.late), early: summary(groups.early) };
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
