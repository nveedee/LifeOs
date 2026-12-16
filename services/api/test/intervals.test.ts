import { test } from 'node:test';
import assert from 'node:assert/strict';
import { configFromEnv, createClient } from '../src/intervals/client';
import { localDate } from '../src/intervals/service';

test('ohne Zugangsdaten keine Konfiguration', () => {
  assert.equal(configFromEnv({}), undefined);
  assert.equal(configFromEnv({ INTERVALS_ATHLETE_ID: 'i1' }), undefined);
});

test('Client sendet Basic-Auth mit Benutzer API_KEY', async () => {
  let url = '';
  let auth = '';
  const client = createClient({ athleteId: 'i1', apiKey: 'geheim' }, async (input, init) => {
    url = String(input);
    auth = new Headers(init?.headers).get('authorization') ?? '';
    return Response.json([]);
  });
  await client.wellness('2026-01-01', '2026-01-02');
  assert.equal(url, 'https://intervals.icu/api/v1/athlete/i1/wellness?oldest=2026-01-01&newest=2026-01-02');
  assert.equal(auth, `Basic ${Buffer.from('API_KEY:geheim').toString('base64')}`);
});

test('Client meldet HTTP-Fehler', async () => {
  const client = createClient({ athleteId: 'i1', apiKey: 'x' }, async () => new Response('', { status: 403 }));
  await assert.rejects(client.activities('2026-01-01', '2026-01-02'), /403/);
});

test('localDate nutzt die Ortszeit', () => {
  assert.equal(localDate(new Date(2026, 0, 5, 0, 30)), '2026-01-05');
});
