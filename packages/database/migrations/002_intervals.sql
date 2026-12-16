-- Import aus Intervals.icu. Die Tageswerte landen in garmin_daily_metrics.

ALTER TABLE garmin_daily_metrics
  ADD COLUMN ctl numeric(6, 2),
  ADD COLUMN atl numeric(6, 2);

CREATE TABLE activities (
  id                text PRIMARY KEY, -- ID aus Intervals.icu
  started_at        timestamp NOT NULL, -- Ortszeit
  type              text NOT NULL,
  name              text NOT NULL,
  duration_seconds  integer,
  distance_m        numeric(10, 1),
  calories          integer,
  training_load     integer,
  avg_hr            integer
);
CREATE INDEX activities_started_at_idx ON activities (started_at);
