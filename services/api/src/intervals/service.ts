import type { Pool } from '@lifeos/database';
import type { Activity, ActivityDetail, DayMetrics, IntervalsOverview } from '@lifeos/shared';
import type { createClient } from './client';

export interface SyncResult {
  wellnessDays: number;
  activities: number;
  skippedActivities: number;
  events: number;
  detailsLoaded: number;
}

export interface IntervalsService {
  sync(days: number): Promise<SyncResult>;
  overview(): Promise<IntervalsOverview>;
  activities(): Promise<Activity[]>;
  activity(id: string): Promise<ActivityDetail | null>;
  history(days: number): Promise<DayMetrics[]>;
}

/** Datum in Ortszeit (toISOString() wäre UTC und nach Mitternacht der falsche Tag). */
export function localDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const ACTIVITY_COLUMNS = `id, started_at::date::text AS date, type, name,
  round(duration_seconds / 60.0)::int AS "durationMinutes",
  round(distance_m / 1000, 1)::float8 AS "distanceKm",
  calories, avg_hr AS "avgHr", training_load AS "trainingLoad"`;

const round = (n: number | null | undefined) => (n == null ? null : Math.round(n));

export function createIntervalsService(pool: Pool, client: ReturnType<typeof createClient>): IntervalsService {
  return {
    async sync(days) {
      const now = new Date();
      const newest = localDate(now);
      const oldest = localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1));
      const nextYear = localDate(new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()));
      const [wellness, activities, events, profile, sportSettings] = await Promise.all([
        client.wellness(oldest, newest),
        client.activities(oldest, newest),
        client.events(oldest, nextYear),
        client.profile(),
        client.sportSettings(),
      ]);

      // COALESCE: fehlende Werte überschreiben keine vorhandenen.
      for (const w of wellness) {
        await pool.query(
          `INSERT INTO garmin_daily_metrics AS m (day, steps, resting_hr, hrv_ms, sleep_minutes, sleep_score, ctl, atl, source)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'intervals.icu')
           ON CONFLICT (day) DO UPDATE SET
             steps = COALESCE(EXCLUDED.steps, m.steps),
             resting_hr = COALESCE(EXCLUDED.resting_hr, m.resting_hr),
             hrv_ms = COALESCE(EXCLUDED.hrv_ms, m.hrv_ms),
             sleep_minutes = COALESCE(EXCLUDED.sleep_minutes, m.sleep_minutes),
             sleep_score = COALESCE(EXCLUDED.sleep_score, m.sleep_score),
             ctl = COALESCE(EXCLUDED.ctl, m.ctl),
             atl = COALESCE(EXCLUDED.atl, m.atl),
             source = EXCLUDED.source`,
          [
            w.id,
            round(w.steps),
            round(w.restingHR),
            round(w.hrv),
            w.sleepSecs == null ? null : Math.round(w.sleepSecs / 60),
            round(w.sleepScore),
            w.ctl ?? null,
            w.atl ?? null,
          ],
        );
      }

      for (const w of wellness) {
        await pool.query(
          `UPDATE garmin_daily_metrics SET vo2max = COALESCE($2, vo2max), sleep_quality = COALESCE($3, sleep_quality),
             floors_climbed = COALESCE($4, floors_climbed), raw = $5 WHERE day = $1`,
          [w.id, w.vo2max ?? null, round(w.sleepQuality), round(w.floorsClimbed), JSON.stringify(w)],
        );
        if (w.weight == null) continue;
        await pool.query(
          `INSERT INTO weight_entries (measured_at, weight_kg, body_fat_pct, source)
           VALUES ($1::date + time '12:00', $2, $3, 'intervals.icu')
           ON CONFLICT (measured_at) WHERE source = 'intervals.icu'
           DO UPDATE SET weight_kg = EXCLUDED.weight_kg, body_fat_pct = EXCLUDED.body_fat_pct`,
          [w.id, w.weight, w.bodyFat ?? null],
        );
      }

      for (const e of events) {
        await pool.query(
          `INSERT INTO planned_events (id, starts_at, category, type, name, raw) VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET starts_at = EXCLUDED.starts_at, category = EXCLUDED.category,
             type = EXCLUDED.type, name = EXCLUDED.name, raw = EXCLUDED.raw`,
          [String(e.id), e.start_date_local, e.category, e.type, e.name, JSON.stringify(e)],
        );
      }

      for (const [name, data] of Object.entries({ profile, sportSettings })) {
        await pool.query(
          `INSERT INTO intervals_documents (name, data) VALUES ($1, $2)
           ON CONFLICT (name) DO UPDATE SET data = EXCLUDED.data, fetched_at = now()`,
          [name, JSON.stringify(data)],
        );
      }

      // Aktivitäten aus Strava liefert die API nur als leere Hülle ohne Typ.
      const usable = activities.filter((a) => a.type && a.start_date_local);
      for (const a of usable) {
        await pool.query(
          `INSERT INTO activities (id, started_at, type, name, duration_seconds, distance_m, calories, training_load, avg_hr)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO UPDATE SET
             started_at = EXCLUDED.started_at, type = EXCLUDED.type, name = EXCLUDED.name,
             duration_seconds = EXCLUDED.duration_seconds, distance_m = EXCLUDED.distance_m,
             calories = EXCLUDED.calories, training_load = EXCLUDED.training_load, avg_hr = EXCLUDED.avg_hr`,
          [
            a.id,
            a.start_date_local,
            a.type,
            a.name ?? a.type,
            round(a.moving_time),
            a.distance ?? null,
            round(a.calories),
            round(a.icu_training_load),
            round(a.average_heartrate),
          ],
        );
      }

      for (const a of usable) {
        await pool.query('UPDATE activities SET raw = $2 WHERE id = $1', [a.id, JSON.stringify(a)]);
      }

      // Runden und Verläufe nur für Aktivitäten laden, bei denen sie noch fehlen (nacheinander, schont die API).
      const missing = await pool.query<{ id: string }>('SELECT id FROM activities WHERE streams IS NULL');
      let detailsLoaded = 0;
      for (const { id } of missing.rows) {
        try {
          const details = await client.activityDetails(id);
          const streams = await client.streams(id);
          await pool.query('UPDATE activities SET intervals = $2, streams = $3 WHERE id = $1', [
            id,
            JSON.stringify(details.icu_intervals ?? []),
            JSON.stringify(streams),
          ]);
          detailsLoaded++;
        } catch (err) {
          console.error(`Details für Aktivität ${id} fehlen:`, (err as Error).message);
        }
      }

      return {
        events: events.length,
        detailsLoaded,
        wellnessDays: wellness.length,
        activities: usable.length,
        skippedActivities: activities.length - usable.length,
      };
    },

    async activities() {
      const { rows } = await pool.query<Activity>(`SELECT ${ACTIVITY_COLUMNS} FROM activities ORDER BY started_at DESC`);
      return rows;
    },

    async activity(id) {
      const { rows } = await pool.query(
        `SELECT ${ACTIVITY_COLUMNS}, to_char(started_at, 'HH24:MI') AS "startTime", raw, streams
         FROM activities WHERE id = $1`,
        [id],
      );
      if (!rows[0]) return null;
      const { raw, streams, ...activity } = rows[0];
      const heart: number[] = (streams?.find((s: any) => s.type === 'heartrate')?.data ?? []).filter((v: unknown) => typeof v === 'number');
      const step = Math.max(1, Math.ceil(heart.length / 80));
      return {
        ...activity,
        maxHr: round(raw?.max_heartrate),
        elevationM: round(raw?.total_elevation_gain),
        zoneSeconds: raw?.icu_hr_zone_times ?? [],
        heart: heart.filter((_, i) => i % step === 0),
      };
    },

    async history(days) {
      // Eine Zeile pro Kalendertag, auch wenn für den Tag nichts vorliegt.
      const { rows } = await pool.query<DayMetrics>(
        `SELECT d::date::text AS day, m.steps, m.sleep_minutes AS "sleepMinutes", m.sleep_score AS "sleepScore",
                m.resting_hr AS "restingHr", m.hrv_ms AS "hrvMs"
         FROM generate_series($1::date - ($2::int - 1), $1::date, interval '1 day') AS d
         LEFT JOIN garmin_daily_metrics m ON m.day = d::date
         ORDER BY d`,
        [localDate(new Date()), days],
      );
      return rows;
    },

    async overview() {
      // Pro Wert der neueste vorhandene Stand der letzten 3 Tage (Schlaf/HRV kommen oft verzögert).
      const latest = (column: string) =>
        `(SELECT ${column} FROM garmin_daily_metrics
          WHERE ${column} IS NOT NULL AND day >= $1::date - 2 AND day <= $1::date ORDER BY day DESC LIMIT 1)`;
      const { rows } = await pool.query(
        `SELECT
           (SELECT max(day)::text FROM garmin_daily_metrics WHERE day <= $1::date) AS day,
           ${latest('steps')} AS steps,
           ${latest('sleep_minutes')} AS "sleepMinutes",
           ${latest('sleep_score')} AS "sleepScore",
           ${latest('resting_hr')} AS "restingHr",
           ${latest('hrv_ms')} AS "hrvMs",
           ${latest('ctl')}::float8 AS fitness,
           ${latest('atl')}::float8 AS fatigue,
           (SELECT weight_kg::float8 FROM weight_entries ORDER BY measured_at DESC LIMIT 1) AS "weightKg",
           (SELECT vo2max::float8 FROM garmin_daily_metrics WHERE vo2max IS NOT NULL AND day <= $1::date
             ORDER BY day DESC LIMIT 1) AS vo2max`,
        [localDate(new Date())],
      );
      const activities = await pool.query<Activity>(
        `SELECT ${ACTIVITY_COLUMNS} FROM activities ORDER BY started_at DESC LIMIT 5`,
      );
      return { ...rows[0], activities: activities.rows };
    },
  };
}
