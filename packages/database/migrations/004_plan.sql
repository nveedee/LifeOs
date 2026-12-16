-- Trainingsplan: Sätze, Tagesziele, Taillenumfang.

CREATE TABLE workout_sets (
  day        date NOT NULL,
  exercise   text NOT NULL,
  set_no     integer NOT NULL CHECK (set_no > 0),
  weight_kg  numeric(6, 2),
  reps       integer NOT NULL CHECK (reps > 0),
  PRIMARY KEY (day, exercise, set_no)
);

CREATE TABLE daily_checks (
  day        date PRIMARY KEY,
  protein_g  integer NOT NULL DEFAULT 0,
  creatine   boolean NOT NULL DEFAULT false
);

CREATE TABLE waist_entries (
  day       date PRIMARY KEY,
  waist_cm  numeric(5, 1) NOT NULL
);
