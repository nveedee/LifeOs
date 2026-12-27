import { weekStreak } from '@lifeos/shared';
import assert from 'node:assert/strict';
import { test } from 'node:test';

// 2026-12-14 ist ein Montag.
const week = (monday: number) => [monday, monday + 2, monday + 4].map((d) => `2026-12-${String(d).padStart(2, '0')}`);

test('Wochen-Serie zählt erreichte Wochen nacheinander', () => {
  const days = [...week(7), ...week(14)];
  assert.deepEqual(weekStreak(days, '2026-12-22'), { thisWeek: 0, streak: 2, goal: 3 });
  assert.equal(weekStreak([...days, ...week(21)], '2026-12-27').streak, 3);
  assert.equal(weekStreak(days, '2026-12-28').streak, 0); // eine ganze Woche ausgelassen
  assert.equal(weekStreak(['2026-12-21', '2026-12-21'], '2026-12-22').thisWeek, 1);
});
