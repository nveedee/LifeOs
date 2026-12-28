import type { Pool } from '@lifeos/database';
import type { DayDetail, PlanState, Progress } from '@lifeos/shared';
import express, { Router } from 'express';
import { LEARN, learnEnergy } from '@lifeos/shared';
import type { ApiModule } from './placeholder';

const isDay = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const inRange = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && v >= min && v <= max;
const isSetKey = (b: any) =>
  isDay(b?.day) && typeof b.exercise === 'string' && b.exercise.length <= 40 && inRange(b.setNo, 1, 10);

export function createPlanModule(pool?: Pool): ApiModule {
  const router = Router();
  router.use(express.json());
  router.use((_req, res, next) => {
    if (pool) return next();
    res.status(503).json({ error: 'Keine Datenbank' });
  });
  const invalid = (res: express.Response) => void res.status(400).json({ error: 'Ungültige Eingabe' });

  router.get('/state', async (req, res) => {
    const { day } = req.query;
    if (!isDay(day)) return invalid(res);
    const columns = 'day::text AS day, exercise, set_no AS "setNo", weight_kg::float8 AS "weightKg", reps';
    const [sets, last, daily, body, weights] = await Promise.all([
      pool!.query(`SELECT ${columns} FROM workout_sets WHERE day = $1 ORDER BY exercise, set_no`, [day]),
      pool!.query(
        `SELECT ${columns} FROM workout_sets w
         WHERE day = (SELECT max(day) FROM workout_sets p WHERE p.exercise = w.exercise AND p.day < $1)
         ORDER BY exercise, set_no`,
        [day],
      ),
      pool!.query('SELECT protein_g AS "proteinG", creatine FROM daily_checks WHERE day = $1', [day]),
      pool!.query(
        `SELECT day::text, w.waist_cm::float8 AS "waistCm",
                (SELECT weight_kg::float8 FROM weight_entries e WHERE e.measured_at::date = w.day
                 ORDER BY (source = 'manual') DESC LIMIT 1) AS "weightKg"
         FROM waist_entries w ORDER BY day DESC LIMIT 6`,
      ),
      // Ein Wert je Tag, von Hand erfasst vor der Waage aus Intervals.icu.
      pool!.query(
        `SELECT DISTINCT ON (measured_at::date) measured_at::date::text AS day, weight_kg::float8 AS "weightKg"
         FROM weight_entries WHERE measured_at::date > $1::date - 30 AND measured_at::date <= $1::date
         ORDER BY measured_at::date, (source = 'manual') DESC`,
        [day],
      ),
    ]);
    const state: PlanState = {
      sets: sets.rows,
      last: last.rows,
      daily: daily.rows[0] ?? { proteinG: 0, creatine: false },
      body: body.rows,
      weights: weights.rows,
    };
    res.json(state);
  });

  router.get('/day', async (req, res) => {
    const { day } = req.query;
    if (!isDay(day)) return invalid(res);
    const [sets, rest] = await Promise.all([
      pool!.query(
        `SELECT exercise, set_no AS "setNo", weight_kg::float8 AS "weightKg", reps
         FROM workout_sets WHERE day = $1 ORDER BY exercise, set_no`,
        [day],
      ),
      pool!.query(
        `SELECT (SELECT weight_kg::float8 FROM weight_entries WHERE measured_at::date = d.day
                 ORDER BY (source = 'manual') DESC LIMIT 1) AS "weightKg",
                coalesce(c.protein_g, 0)::float8 AS "proteinExtraG", coalesce(c.creatine, false) AS creatine,
                m.steps, m.sleep_minutes AS "sleepMinutes", m.resting_hr AS "restingHr", m.hrv_ms AS "hrvMs"
         FROM (SELECT $1::date AS day) d
         LEFT JOIN daily_checks c ON c.day = d.day
         LEFT JOIN garmin_daily_metrics m ON m.day = d.day`,
        [day],
      ),
    ]);
    const detail: DayDetail = { sets: sets.rows, ...rest.rows[0] };
    res.json(detail);
  });

  // Aus Essen, Sport und Gewicht gelernter Verbrauch.
  router.get('/energy', async (req, res) => {
    const { day } = req.query;
    if (!isDay(day)) return invalid(res);
    const since = `$1::date - ${LEARN.window}`;
    const [food, sport, weights] = await Promise.all([
      pool!.query(
        `SELECT e.eaten_at::date::text AS day, sum(x.kcal * e.grams / 100)::float8 AS kcal
         FROM food_entries e JOIN foods x ON x.id = e.food_id
         WHERE e.eaten_at::date >= ${since} GROUP BY 1`,
        [day],
      ),
      pool!.query(
        `SELECT started_at::date::text AS day, coalesce(sum(calories), 0)::float8 AS kcal
         FROM activities WHERE started_at::date >= ${since} GROUP BY 1`,
        [day],
      ),
      pool!.query(
        `SELECT DISTINCT ON (measured_at::date) measured_at::date::text AS day, weight_kg::float8 AS "weightKg"
         FROM weight_entries WHERE measured_at::date >= ${since}
         ORDER BY measured_at::date, (source = 'manual') DESC`,
        [day],
      ),
    ]);
    res.json(learnEnergy({ today: day, food: food.rows, sport: sport.rows, weights: weights.rows }));
  });

  // Verlauf der letzten 14 Tage, Kraftwerte und Körpermasse.
  router.get('/progress', async (req, res) => {
    const { day } = req.query;
    if (!isDay(day)) return invalid(res);
    const [days, lifts, body] = await Promise.all([
      pool!.query(
        `SELECT d::date::text AS day,
                (coalesce(c.protein_g, 0) + coalesce(f.protein, 0))::float8 AS "proteinG",
                coalesce(f.kcal, 0)::float8 AS kcal,
                coalesce(c.creatine, false) AS creatine
         FROM generate_series($1::date - 13, $1::date, interval '1 day') d
         LEFT JOIN daily_checks c ON c.day = d::date
         LEFT JOIN (SELECT e.eaten_at::date AS day, round(sum(x.protein_g * e.grams / 100)) AS protein,
                           round(sum(x.kcal * e.grams / 100)) AS kcal
                    FROM food_entries e JOIN foods x ON x.id = e.food_id GROUP BY 1) f ON f.day = d::date
         ORDER BY d`,
        [day],
      ),
      pool!.query(
        `SELECT DISTINCT ON (exercise, day) exercise, day::text, weight_kg::float8 AS "weightKg", reps
         FROM workout_sets ORDER BY exercise, day, weight_kg DESC NULLS LAST, reps DESC`,
      ),
      pool!.query(
        `SELECT day::text, w.waist_cm::float8 AS "waistCm",
                (SELECT weight_kg::float8 FROM weight_entries e WHERE e.measured_at::date = w.day
                 ORDER BY (source = 'manual') DESC LIMIT 1) AS "weightKg"
         FROM waist_entries w ORDER BY day`,
      ),
    ]);
    const progress: Progress = { days: days.rows, lifts: lifts.rows, body: body.rows };
    res.json(progress);
  });

  router.put('/sets', async (req, res) => {
    const b = req.body;
    if (!isSetKey(b) || !inRange(b.reps, 1, 600) || !(b.weightKg === null || inRange(b.weightKg, 0, 500)))
      return invalid(res);
    await pool!.query(
      `INSERT INTO workout_sets (day, exercise, set_no, weight_kg, reps) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (day, exercise, set_no) DO UPDATE SET weight_kg = EXCLUDED.weight_kg, reps = EXCLUDED.reps`,
      [b.day, b.exercise, b.setNo, b.weightKg, Math.round(b.reps)],
    );
    res.status(204).end();
  });

  router.delete('/sets', async (req, res) => {
    const b = req.body;
    if (!isSetKey(b)) return invalid(res);
    await pool!.query('DELETE FROM workout_sets WHERE day = $1 AND exercise = $2 AND set_no = $3', [
      b.day,
      b.exercise,
      b.setNo,
    ]);
    res.status(204).end();
  });

  router.put('/daily', async (req, res) => {
    const b = req.body;
    if (!isDay(b?.day) || !inRange(b.proteinG, 0, 600) || typeof b.creatine !== 'boolean') return invalid(res);
    await pool!.query(
      `INSERT INTO daily_checks (day, protein_g, creatine) VALUES ($1, $2, $3)
       ON CONFLICT (day) DO UPDATE SET protein_g = EXCLUDED.protein_g, creatine = EXCLUDED.creatine`,
      [b.day, Math.round(b.proteinG), b.creatine],
    );
    res.status(204).end();
  });

  router.put('/weight', async (req, res) => {
    const b = req.body;
    if (!isDay(b?.day) || !inRange(b.weightKg, 30, 300)) return invalid(res);
    await pool!.query(`DELETE FROM weight_entries WHERE source = 'manual' AND measured_at::date = $1`, [b.day]);
    await pool!.query(`INSERT INTO weight_entries (measured_at, weight_kg) VALUES ($1::date + time '12:00', $2)`, [b.day, b.weightKg]);
    res.status(204).end();
  });

  router.put('/body', async (req, res) => {
    const b = req.body;
    if (!isDay(b?.day) || !inRange(b.waistCm, 40, 200) || !inRange(b.weightKg, 30, 300)) return invalid(res);
    await pool!.query(
      `INSERT INTO waist_entries (day, waist_cm) VALUES ($1, $2)
       ON CONFLICT (day) DO UPDATE SET waist_cm = EXCLUDED.waist_cm`,
      [b.day, b.waistCm],
    );
    await pool!.query(`DELETE FROM weight_entries WHERE source = 'manual' AND measured_at::date = $1`, [b.day]);
    await pool!.query(`INSERT INTO weight_entries (measured_at, weight_kg) VALUES ($1::date + time '12:00', $2)`, [
      b.day,
      b.weightKg,
    ]);
    res.status(204).end();
  });

  return { name: 'plan', router };
}
