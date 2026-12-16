import type { Pool } from '@lifeos/database';
import type { CaffeineState } from '@lifeos/shared';
import express, { Router } from 'express';
import type { ApiModule } from './placeholder';

const isDay = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isTime = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const isMg = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 600;

const SETTINGS = `to_char(wake_time, 'HH24:MI') AS "wakeTime", coffee_mg AS "coffeeMg", auto, since::text`;

export function createCaffeineModule(pool?: Pool): ApiModule {
  const router = Router();
  router.use(express.json());
  router.use((_req, res, next) => {
    if (pool) return next();
    res.status(503).json({ error: 'Keine Datenbank' });
  });
  const invalid = (res: express.Response) => void res.status(400).json({ error: 'Ungültige Eingabe' });

  // Tag und Uhrzeit kommen vom Gerät, damit die Ortszeit stimmt.
  router.get('/', async (req, res) => {
    const { day, time } = req.query;
    if (!isDay(day) || !isTime(time)) return invalid(res);
    await pool!.query('UPDATE caffeine_settings SET since = $1 WHERE since IS NULL', [day]);
    // Morgenkaffee nachtragen: Montag bis Freitag, 5 Minuten nach der Aufstehzeit (höchstens 60 Tage zurück).
    await pool!.query(
      `INSERT INTO caffeine_entries (day, time, mg, label, auto)
       SELECT d::date, s.wake_time + interval '5 minutes', s.coffee_mg, 'Morgenkaffee', true
       FROM caffeine_settings s,
            generate_series(greatest(s.since, $1::date - 60), $1::date, interval '1 day') d
       WHERE s.auto AND extract(isodow FROM d) <= 5
         AND d::date + s.wake_time + interval '5 minutes' <= $1::date + $2::time
       ON CONFLICT (day) WHERE auto DO NOTHING`,
      [day, time],
    );
    const [settings, entries] = await Promise.all([
      pool!.query(`SELECT ${SETTINGS} FROM caffeine_settings`),
      pool!.query(
        `SELECT id::int, day::text, to_char(time, 'HH24:MI') AS time, mg, label, auto
         FROM caffeine_entries WHERE NOT deleted AND day > $1::date - 30 ORDER BY day DESC, time DESC, id DESC`,
        [day],
      ),
    ]);
    const state: CaffeineState = { settings: settings.rows[0], entries: entries.rows };
    res.json(state);
  });

  router.post('/', async (req, res) => {
    const b = req.body;
    const label = typeof b?.label === 'string' ? b.label.trim().slice(0, 40) : '';
    if (!isDay(b?.day) || !isTime(b.time) || !isMg(b.mg) || !label) return invalid(res);
    await pool!.query('INSERT INTO caffeine_entries (day, time, mg, label) VALUES ($1, $2, $3, $4)', [
      b.day,
      b.time,
      b.mg,
      label,
    ]);
    res.status(204).end();
  });

  router.delete('/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return invalid(res);
    await pool!.query('UPDATE caffeine_entries SET deleted = true WHERE id = $1', [id]);
    res.status(204).end();
  });

  router.put('/settings', async (req, res) => {
    const b = req.body;
    if (!isDay(b?.day) || !isTime(b.wakeTime) || !isMg(b.coffeeMg) || typeof b.auto !== 'boolean') return invalid(res);
    await pool!.query('UPDATE caffeine_settings SET wake_time = $1, coffee_mg = $2, auto = $3', [
      b.wakeTime,
      b.coffeeMg,
      b.auto,
    ]);
    // Der heutige Automatik-Eintrag zieht mit; frühere Tage bleiben, wie sie waren.
    await pool!.query(
      `UPDATE caffeine_entries SET time = $2::time + interval '5 minutes', mg = $3 WHERE auto AND day = $1`,
      [b.day, b.wakeTime, b.coffeeMg],
    );
    res.status(204).end();
  });

  return { name: 'caffeine', router };
}
