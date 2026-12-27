import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseKcal, goalKcal, macroGoals } from '@lifeos/shared';

test('Verbrauch ohne Training nach Mifflin-St Jeor', () => {
  assert.equal(baseKcal(73), 2370);
  assert.equal(baseKcal(null), 2370);
  assert.equal(baseKcal(80), 2470);
  assert.equal(goalKcal(73, 300), 2420);
});

test('Tagesmengen zum Kalorienziel', () => {
  assert.deepEqual(macroGoals(2120, 140), { kcal: 2120, protein: 140, fat: 71, carbs: 230, sugar: 53 });
});
