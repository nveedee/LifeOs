// Wochen-Serie: wie viele Wochen (Montag bis Sonntag) nacheinander das Sportziel erreicht wurde.
import { WEEKLY_WORKOUTS } from './plan';

const DAY = 86_400_000;
const shift = (day: string, by: number) => new Date(Date.parse(day) + by * DAY).toISOString().slice(0, 10);

/** `sportDays` = Tage mit Sport (YYYY-MM-DD, doppelte zählen einmal). */
export function weekStreak(sportDays: string[], today: string) {
  const days = new Set(sportDays);
  const monday = shift(today, -((new Date(Date.parse(today)).getUTCDay() + 6) % 7));
  const count = (start: string) => Array.from({ length: 7 }, (_, i) => shift(start, i)).filter((d) => days.has(d)).length;

  const thisWeek = count(monday);
  // Die laufende Woche zählt, sobald das Ziel erreicht ist; vorher reisst sie die Serie nicht ab.
  let streak = thisWeek >= WEEKLY_WORKOUTS ? 1 : 0;
  for (let start = shift(monday, -7); count(start) >= WEEKLY_WORKOUTS; start = shift(start, -7)) streak++;
  return { thisWeek, streak, goal: WEEKLY_WORKOUTS };
}
