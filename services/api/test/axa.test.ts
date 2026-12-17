import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAxaCanteen, dishesFor, isoWeek, plain } from '../src/nutrition/axa';

const product = (over: object = {}) => ({
  Id: '1',
  Name: 'Korean Bao Buns',
  Teaser: 'Knuspriger Schweinebauch',
  WeightInGrams: 504,
  NutritionFacts: { KCalPer100: '161', ProteinsPer100: 9.565038, CarbsPer100: 19.1, FatsPer100: 5.32455 },
  ...over,
});
const week = {
  Days: [
    { Date: '2030-01-07T00:00:00Z', Categories: [{ Name: "Chef's Choice", Products: [product(), product({ Id: '2', WeightInGrams: 0 })] }] },
    { Date: '2030-01-08T00:00:00Z', Categories: [] },
  ],
};

test('Wochennummer wie die Menüseite (ISO)', () => {
  assert.deepEqual(isoWeek('2026-12-17'), { year: 2026, week: 51 });
  assert.deepEqual(isoWeek('2027-01-01'), { year: 2026, week: 53 });
  assert.deepEqual(isoWeek('2026-02-09'), { year: 2026, week: 7 });
});

test('Gerichte des Tages mit Nährwerten je 100 g, Unlesbares fällt weg', () => {
  assert.deepEqual(dishesFor(week, '2030-01-07'), [
    { station: 'chef-s-choice-1', name: 'Korean Bao Buns', description: 'Knuspriger Schweinebauch', grams: 504, kcal: 161, protein: 9.6, carbs: 19.1, fat: 5.3 },
  ]);
  assert.deepEqual(dishesFor(week, '2030-01-08'), []);
  assert.deepEqual(dishesFor({}, '2030-01-07'), []);
});

test('Firestore-Werte werden zu JSON', () => {
  assert.deepEqual(plain({ mapValue: { fields: { a: { integerValue: '3' }, b: { arrayValue: { values: [{ stringValue: 'x' }] } }, c: { nullValue: null } } } }), { a: 3, b: ['x'], c: null });
});

/** Gegenstück zu `plain`: JSON in das Firestore-REST-Format. */
const fs = (v: any): any =>
  Array.isArray(v) ? { arrayValue: { values: v.map(fs) } }
  : v && typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fs(x)])) } }
  : typeof v === 'number' ? { doubleValue: v }
  : { stringValue: v };
const stub = (weekDoc: Response) =>
  (async (url: string) => {
    if (url.includes('NewIdentity')) return Response.json({ ApiKey: 'k' });
    if (url.includes('FirebaseInfo')) return Response.json({ CustomToken: 't' });
    if (url.includes('signInWithCustomToken')) return Response.json({ idToken: 'id' });
    return weekDoc;
  }) as typeof fetch;

test('Menü wird über die anonyme Sitzung geladen und zwischengespeichert', async () => {
  let calls = 0;
  const doc = { fields: fs(week).mapValue.fields };
  const base = stub(Response.json(doc));
  const canteen = createAxaCanteen((async (url: string, init?: RequestInit) => {
    if (url.includes('/Weeks/')) calls++;
    return base(url, init);
  }) as typeof fetch);
  assert.equal((await canteen('2030-01-07'))[0].name, 'Korean Bao Buns');
  await canteen('2030-01-07');
  assert.equal(calls, 1);
});

test('unveröffentlichte Woche ist leer, geändertes Format ein Fehler', async () => {
  assert.deepEqual(await createAxaCanteen(stub(new Response('{}', { status: 404 })))('2030-01-07'), []);
  await assert.rejects(createAxaCanteen(stub(Response.json({ fields: { Name: { stringValue: 'x' } } })))('2030-01-07'));
});
