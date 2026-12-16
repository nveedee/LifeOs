import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app';
import { createToken, validToken } from '../src/auth';
import { buildFromEnv } from '../src/context';

const password = 'ein-langes-testpasswort';
const pool = { query: async () => ({ rows: [{ failures: 0 }] }) } as any;

test('Token gilt nur mit richtigem Passwort und bis zum Ablauf', () => {
  const token = createToken(password, 1000);
  assert.equal(validToken(password, token, 999), true);
  assert.equal(validToken(password, token, 1001), false);
  assert.equal(validToken('anderes-passwort', token, 999), false);
  assert.equal(validToken(password, `9999999999999.${token.split('.')[1]}`, 999), false);
});

test('ohne Anmeldung gibt kein Datenpfad etwas heraus', async () => {
  const server = createApp({ pool, auth: { password, pool } }).listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const paths = [
      '/api/dashboard/today',
      '/api/intervals/today',
      '/api/intervals/activities',
      '/api/intervals/history',
      '/api/plan/state?day=2026-01-01',
      '/api/nutrition/entries?day=2026-01-01',
      '/api/cron/sync',
    ];
    for (const path of paths) assert.equal((await fetch(base + path)).status, 401, path);

    const login = (value: string) =>
      fetch(`${base}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: value }),
      });
    assert.equal((await login('falsch')).status, 401);
    const ok = await login(password);
    assert.equal(ok.status, 204);
    const cookie = ok.headers.get('set-cookie')!;
    assert.match(cookie, /HttpOnly; SameSite=Strict/);
    const session = await fetch(`${base}/api/session`, { headers: { cookie: cookie.split(';')[0] } });
    assert.deepEqual(await session.json(), { authenticated: true });
  } finally {
    server.close();
  }
});

test('auf Vercel startet die App nicht ohne starkes Passwort', () => {
  assert.throws(() => buildFromEnv({ VERCEL: '1' }), /APP_PASSWORD/);
  assert.throws(() => buildFromEnv({ VERCEL: '1', APP_PASSWORD: 'kurz' }), /APP_PASSWORD/);
});
