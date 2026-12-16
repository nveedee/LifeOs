import assert from 'node:assert/strict';
import { test } from 'node:test';
import { weeklyReview } from '@lifeos/shared';

const empty = { days: [], lifts: [], body: [] };

test('Wochen-Check nennt höchstens zwei Punkte, Schlaf zuerst', () => {
  const review = weeklyReview({
    today: '2026-12-20',
    progress: empty,
    nights: [{ day: '2026-12-19', sleepMinutes: 360, steps: 3000 }],
    caffeine: [],
  });
  assert.equal(review.actions.length, 2);
  assert.match(review.actions[0], /Schlaf/);
  assert.equal(review.facts[0].value, '0 von 3');
});

test('Sinkende Kraft und steigende Masse werden erkannt', () => {
  const lift = (exercise: string, day: string, weightKg: number) => ({ exercise, day, weightKg, reps: 8 });
  const review = weeklyReview({
    today: '2027-01-10',
    progress: {
      days: [],
      lifts: [lift('squat', '2026-12-28', 80), lift('squat', '2027-01-04', 70), lift('bench', '2026-12-28', 60), lift('bench', '2027-01-04', 50)],
      body: [
        { day: '2026-12-20', weightKg: 73, waistCm: 80 },
        { day: '2027-01-03', weightKg: 75, waistCm: 83 },
      ],
    },
    nights: [],
    caffeine: [],
  });
  assert.equal(review.down, 2);
  assert.match(review.actions[0], /Kraft sinkt/);
  assert.match(review.actions[1], /200 kcal/);
});
