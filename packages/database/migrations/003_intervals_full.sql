-- Vollständiger Import: zusätzliche Werte plus die Originalantworten als JSON.

ALTER TABLE garmin_daily_metrics
  ADD COLUMN vo2max numeric(5, 2),
  ADD COLUMN sleep_quality integer,
  ADD COLUMN floors_climbed integer,
  ADD COLUMN raw jsonb;

ALTER TABLE activities
  ADD COLUMN raw jsonb,
  ADD COLUMN intervals jsonb, -- Runden/Abschnitte
  ADD COLUMN streams jsonb;   -- Verläufe (Puls, Pace, Höhe ...)

ALTER TABLE weight_entries ADD COLUMN source text NOT NULL DEFAULT 'manual';
CREATE UNIQUE INDEX weight_entries_intervals_idx ON weight_entries (measured_at) WHERE source = 'intervals.icu';

-- Geplante Trainings und Kalendereinträge.
CREATE TABLE planned_events (
  id        text PRIMARY KEY,
  starts_at timestamp NOT NULL,
  category  text,
  type      text,
  name      text,
  raw       jsonb NOT NULL
);

-- Einmalige Objekte: Profil, Sporteinstellungen.
CREATE TABLE intervals_documents (
  name       text PRIMARY KEY,
  data       jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
