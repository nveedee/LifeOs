import { bedtime, compareNights, lastCoffee, mgAtBedtime, sleepGrade } from '@lifeos/shared';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const night = (day: string, sleepScore: number) => ({ day, sleepMinutes: 420, sleepScore });

test('Note kommt von der Uhr, sonst aus der Dauer', () => {
  assert.equal(sleepGrade(night('2026-12-20', 71)), 71);
  assert.equal(sleepGrade({ day: '2026-12-20', sleepMinutes: 360, sleepScore: null }), 75);
  assert.equal(sleepGrade({ day: '2026-12-20', sleepMinutes: null, sleepScore: null }), null);
});

test('Koffein beim Schlafengehen und letzter Kaffee', () => {
  assert.deepEqual(bedtime('06:00', '2026-12-20'), { day: '2026-12-20', time: '22:00' });
  assert.deepEqual(bedtime('09:00', '2026-12-20'), { day: '2026-12-21', time: '01:00' });
  // 5 Stunden Halbwertszeit: von 80 mg um 17:00 bleiben um 22:00 noch 40.
  assert.equal(mgAtBedtime([{ day: '2026-12-20', time: '17:00', mg: 80 }], '06:00', '2026-12-20'), 40);
  assert.equal(lastCoffee([], '06:00', '2026-12-20', '08:00', 80), '18:30');
  assert.equal(lastCoffee([{ day: '2026-12-20', time: '15:00', mg: 200 }], '06:00', '2026-12-20', '16:00', 80), null);
});

test('Nächte mit wenig und viel Koffein werden getrennt', () => {
  const drinks = [{ day: '2026-12-20', time: '20:00', mg: 200 }];
  const result = compareNights(drinks, [night('2026-12-21', 60), night('2026-12-22', 80), night('2026-12-19', 10)], '06:00', '2026-12-20', '2026-12-27');
  assert.deepEqual(result, { low: { nights: 1, grade: 80 }, high: { nights: 1, grade: 60 } });
});
