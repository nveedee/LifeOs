import assert from 'node:assert/strict';
import { test } from 'node:test';
import { weightAdvice, weightTrend } from '@lifeos/shared';

const at = (day: number, weightKg: number) => ({ day: `2027-01-${String(day).padStart(2, '0')}`, weightKg });

test('7-Tage-Schnitt und Veränderung', () => {
  const weights = [at(2, 74), at(4, 74), at(6, 74), at(10, 73), at(12, 73.2), at(14, 72.8)];
  assert.deepEqual(weightTrend(weights, '2027-01-14'), { average: 73, change: -1 });
  assert.deepEqual(weightTrend([at(14, 73)], '2027-01-14'), { average: 73, change: null });
  assert.deepEqual(weightTrend([], '2027-01-14'), { average: null, change: null });
  assert.match(weightAdvice(-1), /mehr/);
});
