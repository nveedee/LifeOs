import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rateDay } from '@lifeos/shared';

const perfect = { sleepMinutes: 480, steps: 9000, proteinG: 150, kcal: 2100, goalKcal: 2120, trained: true, trainingsLast7: 1, creatine: true };

test('Tagesrating', () => {
  assert.deepEqual(rateDay(perfect), { score: 100, tip: 'Starker Tag. Genau so weiter.' });
  // Fehlende Uhrdaten ziehen nichts ab.
  assert.equal(rateDay({ ...perfect, sleepMinutes: null, steps: null }).score, 100);
  // Viel zu wenig essen kostet die Kalorienpunkte.
  assert.equal(rateDay({ ...perfect, kcal: 1000 }).score, 80);
  // Ruhetag zählt, wenn die Woche schon 3 Trainings hat.
  assert.equal(rateDay({ ...perfect, trained: false, trainingsLast7: 3 }).score, 100);
  assert.equal(rateDay({ ...perfect, trained: false }).tip, 'Zeit für etwas Sport.');
});
