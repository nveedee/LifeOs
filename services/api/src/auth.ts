// Anmeldung für die Ein-Personen-App: ein Passwort, danach ein signiertes Cookie.
import type { Pool } from '@lifeos/database';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import express, { type Request, Router } from 'express';

const COOKIE = 'lifeos_session';
const DAYS = 90;
const MAX_FAILURES = 10; // je IP-Adresse in 15 Minuten

const sha256 = (value: string) => createHash('sha256').update(value).digest();
const equals = (a: string, b: string) => timingSafeEqual(sha256(a), sha256(b));

export function createToken(password: string, expires = Date.now() + DAYS * 86_400_000): string {
  const signature = createHmac('sha256', sha256(`lifeos-session:${password}`)).update(String(expires)).digest('hex');
  return `${expires}.${signature}`;
}

export function validToken(password: string, token: string | undefined, now = Date.now()): boolean {
  const expires = Number(token?.split('.')[0]);
  return !!token && expires > now && equals(token, createToken(password, expires));
}

const readCookie = (req: Request) =>
  req
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);

// Auf Vercel setzt die Plattform x-forwarded-for selbst; lokal wäre der Header fälschbar.
const clientIp = (req: Request) =>
  (process.env.VERCEL ? req.get('x-forwarded-for')?.split(',')[0] : req.socket.remoteAddress) ?? 'unbekannt';

export interface AuthOptions {
  password: string;
  pool: Pool;
}

/** Liefert /api/login, /api/session, /api/logout und sperrt alles Weitere ohne gültiges Cookie. */
export function createAuth({ password, pool }: AuthOptions) {
  const router = Router();
  const cookie = (value: string, maxAge: number) =>
    `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${process.env.VERCEL ? '; Secure' : ''}`;

  router.get('/session', (req, res) => {
    res.json({ authenticated: validToken(password, readCookie(req)) });
  });

  router.post('/login', express.json(), async (req, res) => {
    const ip = clientIp(req);
    const { rows } = await pool.query(
      `SELECT count(*)::int AS failures FROM login_failures WHERE ip = $1 AND at > now() - interval '15 minutes'`,
      [ip],
    );
    if (rows[0].failures >= MAX_FAILURES) {
      return void res.status(429).json({ error: 'Zu viele Versuche. Warte 15 Minuten.' });
    }
    if (typeof req.body?.password !== 'string' || !equals(req.body.password, password)) {
      await pool.query('INSERT INTO login_failures (ip) VALUES ($1)', [ip]);
      return void res.status(401).json({ error: 'Falsches Passwort' });
    }
    res.set('Set-Cookie', cookie(createToken(password), DAYS * 86_400)).status(204).end();
  });

  router.post('/logout', (_req, res) => {
    res.set('Set-Cookie', cookie('', 0)).status(204).end();
  });

  router.use((req, res, next) => {
    if (validToken(password, readCookie(req))) return next();
    res.status(401).json({ error: 'Nicht angemeldet' });
  });

  return router;
}
