import { goalKcal, learnEnergy } from '@lifeos/shared';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
const days = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => day(from + i));
const food = (kcal: number) => days(8, 21).map((d) => ({ day: d, kcal }));

test('Gewicht stabil: Verbrauch entspricht dem Essen', () => {
  const weights = days(8, 22).map((d) => ({ day: d, weightKg: 73 }));
  const result = learnEnergy({ today: day(22), food: food(2600), sport: [], weights });
  assert.equal(result.base, 2600);
  assert.equal(goalKcal(73, 0, result.base), 2350);
});

test('Gewicht sinkt: Verbrauch liegt über dem Essen', () => {
  // 0,02 kg pro Tag weniger = 154 kcal Defizit.
  const weights = days(8, 22).map((d, i) => ({ day: d, weightKg: 73 - i * 0.02 }));
  assert.equal(learnEnergy({ today: day(22), food: food(2400), sport: [], weights }).base, 2550);
});

test('Zu wenig oder halb erfasste Tage: noch nichts gelernt', () => {
  const weights = days(20, 22).map((d) => ({ day: d, weightKg: 73 }));
  const result = learnEnergy({ today: day(22), food: food(900), sport: [], weights });
  assert.deepEqual(result, { base: null, total: null, missingFoodDays: 10, missingWeighIns: 2 });
});
