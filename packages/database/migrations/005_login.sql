-- Fehlversuche bei der Anmeldung (Bremse gegen Passwort-Raten).
CREATE TABLE login_failures (
  ip  text NOT NULL,
  at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_failures_ip_at_idx ON login_failures (ip, at);
