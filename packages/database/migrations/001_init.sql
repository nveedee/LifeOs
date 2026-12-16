-- Grundschema (Phase 1). Persönliche Einzelnutzer-App: bewusst keine Benutzertabelle.

CREATE TABLE foods (
  id               bigserial PRIMARY KEY,
  name             text NOT NULL,
  brand            text,
  barcode          text UNIQUE,
  serving_grams    numeric(8, 2) NOT NULL DEFAULT 100,
  kcal             numeric(8, 2) NOT NULL,
  protein_g        numeric(8, 2) NOT NULL DEFAULT 0,
  carbs_g          numeric(8, 2) NOT NULL DEFAULT 0,
  fat_g            numeric(8, 2) NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE food_entries (
  id          bigserial PRIMARY KEY,
  food_id     bigint NOT NULL REFERENCES foods (id),
  eaten_at    timestamptz NOT NULL,
  meal_type   text NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  grams       numeric(8, 2) NOT NULL CHECK (grams > 0)
);
CREATE INDEX food_entries_eaten_at_idx ON food_entries (eaten_at);

CREATE TABLE weight_entries (
  id            bigserial PRIMARY KEY,
  measured_at   timestamptz NOT NULL,
  weight_kg     numeric(5, 2) NOT NULL,
  body_fat_pct  numeric(4, 1)
);
CREATE INDEX weight_entries_measured_at_idx ON weight_entries (measured_at);

-- Tageswerte aus Garmin (Import über FIT/CSV, HealthKit oder später direkte Anbindung).
CREATE TABLE garmin_daily_metrics (
  day                date PRIMARY KEY,
  steps              integer,
  active_kcal        integer,
  resting_hr         integer,
  hrv_ms             integer,
  stress_avg         integer,
  sleep_minutes      integer,
  sleep_score        integer,
  body_battery_max   integer,
  source             text NOT NULL DEFAULT 'import'
);
