// Schlaf bewerten und mit Koffein vergleichen. Feste Regeln, keine KI; das Koffein im Körper ist geschätzt.
import { type CaffeineEntry, caffeineLeft } from './caffeine';
import { TARGETS } from './plan';

/** Darüber kann Koffein den Schlaf spürbar stören (Faustregel, je nach Person verschieden). */
export const BEDTIME_LIMIT_MG = 50;

export interface Night {
  day: string; // Morgen, an dem die Nacht endet
  sleepMinutes: number | null;
  sleepScore: number | null;
}

type Drink = Pick<CaffeineEntry, 'day' | 'time' | 'mg'>;

const shift = (day: string, by: number) => new Date(Date.parse(day) + by * 86_400_000).toISOString().slice(0, 10);
const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const average = (values: number[]) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null);

/** Note 0 bis 100: der Wert der Uhr, sonst aus der Dauer (8 Stunden = 100). */
export function sleepGrade(night: Night): number | null {
  if (night.sleepScore) return night.sleepScore;
  return night.sleepMinutes === null ? null : Math.round(Math.min(1, night.sleepMinutes / TARGETS.sleepMinutes) * 100);
}

/** Angenommene Schlafenszeit für den Abend von `day`: 8 Stunden vor der Aufstehzeit. */
export function bedtime(wakeTime: string, day: string) {
  const [h, m] = wakeTime.split(':').map(Number);
  const minutes = h * 60 + m - TARGETS.sleepMinutes;
  // Wer spät aufsteht, geht erst nach Mitternacht ins Bett.
  return minutes < 0 ? { day, time: clock(minutes + 1440) } : { day: shift(day, 1), time: clock(minutes) };
}

export const mgAtBedtime = (drinks: Drink[], wakeTime: string, day: string) => {
  const bed = bedtime(wakeTime, day);
  return caffeineLeft(drinks, bed.day, bed.time);
};

/** Spätester Zeitpunkt für `mg` Koffein, damit beim Schlafen die Grenze hält; `null` = heute keines mehr. */
export function lastCoffee(drinks: Drink[], wakeTime: string, day: string, now: string, mg: number): string | null {
  const bed = bedtime(wakeTime, day);
  const end = bed.day === day ? Number(bed.time.slice(0, 2)) * 60 + Number(bed.time.slice(3)) : 1425;
  const [h, m] = now.split(':').map(Number);
  for (let t = Math.floor(end / 15) * 15; t >= h * 60 + m; t -= 15) {
    if (caffeineLeft([...drinks, { day, time: clock(t), mg }], bed.day, bed.time) <= BEDTIME_LIMIT_MG) return clock(t);
  }
  return null;
}

/** Nächte seit Beginn der Koffein-Erfassung, getrennt nach wenig und viel Koffein beim Schlafengehen. */
export function compareNights(drinks: Drink[], nights: Night[], wakeTime: string, since: string, today: string) {
  const groups: { low: number[]; high: number[] } = { low: [], high: [] };
  for (const night of nights) {
    const evening = shift(night.day, -1);
    const grade = sleepGrade(night);
    if (grade === null || evening < since || night.day > today) continue;
    groups[mgAtBedtime(drinks, wakeTime, evening) > BEDTIME_LIMIT_MG ? 'high' : 'low'].push(grade);
  }
  return {
    low: { nights: groups.low.length, grade: average(groups.low) },
    high: { nights: groups.high.length, grade: average(groups.high) },
  };
}
