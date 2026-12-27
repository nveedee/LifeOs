// Wochen-Check: feste Regeln aus docs/recomposition.md, keine KI.
import { PLAN_START, TARGETS, WEEKLY_WORKOUTS } from './plan';
import type { Progress } from './progress';

export interface ReviewInput {
  today: string; // YYYY-MM-DD
  progress: Progress;
  sportDays?: string[]; // Tage mit einem Training von der Uhr
  nights: { day: string; sleepMinutes: number | null; steps: number | null }[];
  caffeine: { day: string; time: string }[];
}

export interface Fact {
  label: string;
  value: string;
  ok: boolean | null; // null = zu wenig Daten
}

export interface Review {
  facts: Fact[];
  actions: string[]; // höchstens zwei, wichtigste zuerst
  up: number; // Übungen, die stärker wurden
  down: number;
}

const DAY = 86_400_000;
const shift = (day: string, by: number) => new Date(Date.parse(day) + by * DAY).toISOString().slice(0, 10);
const average = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
const hm = (minutes: number) => `${Math.floor(minutes / 60)} h ${Math.round(minutes % 60)} min`;

/** Geschätztes Maximum (Epley), damit Gewicht und Wiederholungen zusammen zählen. */
const strength = (l: { weightKg: number | null; reps: number }) => (l.weightKg ? l.weightKg * (1 + l.reps / 30) : l.reps);

/** Vergleicht je Übung die neueste Einheit dieser Woche mit der davor. */
function liftTrend(lifts: Progress['lifts'], from: string) {
  let up = 0;
  let down = 0;
  for (const id of new Set(lifts.map((l) => l.exercise))) {
    const sessions = lifts.filter((l) => l.exercise === id).sort((a, b) => a.day.localeCompare(b.day));
    const latest = sessions.at(-1)!;
    const before = sessions.at(-2);
    if (!before || latest.day < from) continue;
    const ratio = strength(latest) / strength(before);
    if (ratio > 1.005) up++;
    else if (ratio < 0.95) down++;
  }
  return { up, down };
}

/** Nachsteuern nach Gewicht und Taille; braucht zwei Messungen mit mindestens 10 Tagen Abstand. */
function bodyAdvice(body: Progress['body'], up: number, down: number): string | null {
  const measured = body.filter((b) => b.weightKg !== null && b.waistCm !== null);
  const latest = measured.at(-1);
  const earlier = latest && [...measured].reverse().find((b) => Date.parse(latest.day) - Date.parse(b.day) >= 10 * DAY);
  if (!latest || !earlier) return null;
  const weeks = (Date.parse(latest.day) - Date.parse(earlier.day)) / (7 * DAY);
  const weight = latest.weightKg! - earlier.weightKg!;
  const waist = latest.waistCm! - earlier.waistCm!;
  if (weight > 0.5 && waist > 1) return 'Gewicht und Taille steigen: rund 200 kcal pro Tag weniger.';
  if (weight / weeks < -0.5 && down === 0 && up === 0) return 'Gewicht fällt schnell, Kraft steht: rund 200 kcal pro Tag mehr.';
  return null;
}

export function weeklyReview({ today, progress, sportDays = [], nights, caffeine }: ReviewInput): Review {
  const from = shift(today, -6);
  const inWeek = (day: string) => day >= from && day <= today;

  // Training: nur Tage zählen, die seit Planstart schon vorbei sind.
  // Jeder Sport von der Uhr zählt, auch ohne eingetragene Sätze.
  const done = new Set([...progress.lifts.map((l) => l.day), ...sportDays].filter(inWeek)).size;
  const start = from > PLAN_START ? from : PLAN_START;
  const passed = Math.max(0, (Date.parse(today) - Date.parse(start)) / DAY);
  const planned = passed >= 6 ? WEEKLY_WORKOUTS : Math.floor((passed * WEEKLY_WORKOUTS) / 7);

  // Heute ist noch nicht fertig, darum zählen beim Protein nur frühere Tage.
  const protein = progress.days.filter((d) => d.day >= shift(today, -7) && d.day < today && d.proteinG > 0);
  const proteinAverage = average(protein.map((d) => d.proteinG));
  const week = nights.filter((n) => inWeek(n.day));
  const sleep = average(week.map((n) => n.sleepMinutes).filter((v): v is number => v !== null));
  const steps = average(week.filter((n) => n.day < today).map((n) => n.steps).filter((v): v is number => v !== null));
  const late = new Set(caffeine.filter((c) => inWeek(c.day) && c.time >= '14:00').map((c) => c.day)).size;
  const { up, down } = liftTrend(progress.lifts, from);

  const enoughProtein = protein.length >= 4;
  const facts: Fact[] = [
    { label: 'Trainingstage', value: `${done} von ${Math.max(planned, done)}`, ok: planned || done ? done >= planned : null },
    {
      label: 'Protein im Schnitt',
      value: proteinAverage === null ? 'nichts erfasst' : `${Math.round(proteinAverage)} g (${protein.length} Tage)`,
      ok: enoughProtein ? proteinAverage! >= TARGETS.proteinG - 10 : null,
    },
    { label: 'Schlaf im Schnitt', value: sleep === null ? '–' : hm(sleep), ok: sleep === null ? null : sleep >= 7 * 60 },
    { label: 'Schritte im Schnitt', value: steps === null ? '–' : String(Math.round(steps)).replace(/\B(?=(\d{3})+$)/g, '’'), ok: steps === null ? null : steps >= TARGETS.steps },
    { label: 'Tage mit Koffein ab 14 Uhr', value: String(late), ok: late <= 1 },
  ];

  // Reihenfolge = Wichtigkeit.
  const candidates = [
    down >= 2 && 'Die Kraft sinkt bei mehreren Übungen: eine leichtere Woche und mehr Schlaf.',
    sleep !== null && sleep < 7 * 60 && `Schlaf war im Schnitt ${hm(sleep)}: an 4 Abenden 30 Minuten früher ins Bett.`,
    bodyAdvice(progress.body, up, down),
    done < planned && `${planned - done} Training${planned - done === 1 ? '' : 's'} zu wenig: trag dir die nächsten Sporttage in den Kalender ein.`,
    enoughProtein && proteinAverage! < TARGETS.proteinG - 10 && `Protein liegt bei ${Math.round(proteinAverage!)} g: eine Portion Quark oder Shake pro Tag dazu.`,
    !enoughProtein && 'Erfass an mindestens 4 Tagen dein Essen, sonst lässt sich das Protein nicht beurteilen.',
    late >= 2 && `An ${late} Tagen Koffein nach 14 Uhr: ab Mittag keines mehr.`,
    steps !== null && steps < TARGETS.steps && 'Zu wenig Schritte: täglich 15 Minuten zu Fuss dazu.',
  ];
  return { facts, actions: candidates.filter((c): c is string => !!c).slice(0, 2), up, down };
}
