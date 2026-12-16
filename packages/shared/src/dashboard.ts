export type RecoveryLevel = 'poor' | 'moderate' | 'good';

/** Tagesübersicht für das Dashboard. */
export interface DailySummary {
  date: string; // ISO-Datum (YYYY-MM-DD)
  performanceScore: number; // 0–100, kein medizinischer Wert
  recovery: RecoveryLevel;
  caloriesConsumed: number; // kcal
  proteinGrams: number;
  proteinTargetGrams: number;
  steps: number;
  sleepMinutes: number;
  coachFocus: string;
}

/** Beispielwerte aus dem Konzept. Echte Daten kommen ab den Phasen Nutrition und Garmin. */
export const exampleDailySummary: DailySummary = {
  date: '2026-01-01',
  performanceScore: 82,
  recovery: 'good',
  caloriesConsumed: 1850,
  proteinGrams: 112,
  proteinTargetGrams: 160,
  steps: 8420,
  sleepMinutes: 8 * 60 + 12,
  coachFocus:
    'Die Proteinzufuhr liegt noch unter dem Beispiel-Tagesziel. Plane eine proteinreiche Mahlzeit ein.',
};
