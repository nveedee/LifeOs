-- Koffein: Einträge und Einstellung für den automatischen Morgenkaffee.
CREATE TABLE caffeine_entries (
  id       bigserial PRIMARY KEY,
  day      date NOT NULL,
  time     time NOT NULL,          -- Ortszeit
  mg       integer NOT NULL CHECK (mg BETWEEN 1 AND 600),
  label    text NOT NULL,
  auto     boolean NOT NULL DEFAULT false,
  deleted  boolean NOT NULL DEFAULT false -- gelöschte Automatik-Einträge bleiben, damit sie nicht wiederkommen
);
CREATE INDEX caffeine_entries_day_idx ON caffeine_entries (day);
CREATE UNIQUE INDEX caffeine_entries_auto_idx ON caffeine_entries (day) WHERE auto;

CREATE TABLE caffeine_settings (
  id         integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  wake_time  time NOT NULL DEFAULT '06:30',
  coffee_mg  integer NOT NULL DEFAULT 80,
  auto       boolean NOT NULL DEFAULT true,
  since      date -- erster Tag mit Erfassung
);
INSERT INTO caffeine_settings DEFAULT VALUES;
