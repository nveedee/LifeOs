import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextWorkout, planWeek, setsFor, suggestWeight, WORKOUTS } from '@lifeos/shared';

const squat = WORKOUTS.legs.exercises[0];
const set = (reps: number) => ({ exercise: 'squat', setNo: 1, weightKg: 60, reps });

test('Planwoche zählt ab dem Startmontag', () => {
  assert.equal(planWeek(new Date(2026, 11, 14)), 1);
  assert.equal(planWeek(new Date(2026, 11, 20)), 1);
  assert.equal(planWeek(new Date(2026, 11, 21)), 2);
});

test('Sätze steigen von 2 auf 4', () => {
  assert.deepEqual(
    [1, 3, 6].map((w) => setsFor(squat, w)),
    [2, 3, 4],
  );
});

test('Gewicht steigt erst, wenn alle Sätze das obere Ziel erreichen', () => {
  assert.equal(suggestWeight(squat, [set(10), set(10)], 2), 62.5);
  assert.equal(suggestWeight(squat, [set(10), set(8)], 2), 60);
  assert.equal(suggestWeight(squat, [set(10)], 2), 60);
  assert.equal(suggestWeight(squat, [], 2), null);
});

test('Vorschlag: heute Angefangenes, sonst das am längsten Zurückliegende', () => {
  const at = (exercise: string, day: string) => ({ exercise, day, setNo: 1, weightKg: 40, reps: 8 });
  assert.equal(nextWorkout([], []), 'push');
  assert.equal(nextWorkout([], [at('chestpress', '2026-12-28')]), 'pull');
  assert.equal(nextWorkout([], [at('chestpress', '2026-12-28'), at('cablerow', '2026-12-29'), at('legpress', '2026-12-30')]), 'push');
  assert.equal(nextWorkout([at('legpress', '2027-01-02')], []), 'legs');
});
