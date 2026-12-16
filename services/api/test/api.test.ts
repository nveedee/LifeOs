import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app';

async function get(path: string, options?: Parameters<typeof createApp>[0]) {
  const server = createApp(options).listen(0);
  try {
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}${path}`);
    return { status: res.status, body: await res.json() };
  } finally {
    server.close();
  }
}

test('GET /health liefert Status ok', async () => {
  const res = await get('/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { service: 'lifeos-api', status: 'ok', database: 'not_checked' });
});

test('GET /health meldet nicht erreichbare Datenbank', async () => {
  const res = await get('/health', { checkDatabase: async () => false });
  assert.equal(res.body.database, 'unavailable');
});

test('GET /api/dashboard/today liefert Beispieldaten', async () => {
  const res = await get('/api/dashboard/today');
  assert.equal(res.status, 200);
  assert.equal(res.body.example, true);
  assert.equal(typeof res.body.performanceScore, 'number');
});

test('jedes Modul hat einen Status-Endpoint', async () => {
  for (const name of ['nutrition', 'garmin', 'training', 'analytics', 'coaching']) {
    const res = await get(`/api/${name}/status`);
    assert.equal(res.status, 200);
    assert.equal(res.body.module, name);
  }
});

test('unbekannter Pfad liefert 404', async () => {
  assert.equal((await get('/gibt-es-nicht')).status, 404);
});
