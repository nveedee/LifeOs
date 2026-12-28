import assert from 'node:assert/strict';
import { test } from 'node:test';
import { caffeineCurve, caffeineInFood, caffeineLeft } from '@lifeos/shared';

const entry = (day: string, time: string, mg = 100) => ({ id: 1, day, time, mg, label: 'x', auto: false });

test('Koffein halbiert sich nach 5 Stunden, auch über Mitternacht', () => {
  assert.equal(caffeineLeft([entry('2026-12-16', '07:00')], '2026-12-16', '12:00'), 50);
  assert.equal(caffeineLeft([entry('2026-12-16', '22:00')], '2026-12-17', '03:00'), 50);
  assert.equal(caffeineLeft([entry('2026-12-16', '15:00')], '2026-12-16', '12:00'), 0);
});

test('Kurve läuft über Mitternacht und zeigt den Sprung beim Trinken', () => {
  const curve = caffeineCurve([entry('2026-12-16', '07:00')], '2026-12-16');
  assert.equal(curve.length, 97);
  assert.equal(curve.find((p) => p.time === '06:45')?.mg, 0);
  assert.equal(curve.find((p) => p.time === '07:00')?.mg, 100);
  assert.deepEqual([curve.at(-1)?.day, curve.at(-1)?.time], ['2026-12-17', '05:00']);
});

test('Koffein aus gescannten Getränken', () => {
  assert.equal(caffeineInFood('El Tony Mate Zero', 330), 86);
  assert.equal(caffeineInFood('El Tony Mate', 330), 76);
  assert.equal(caffeineInFood('Red Bull Energy Drink', 250), 80);
  assert.equal(caffeineInFood('Coca-Cola', 500), 50);
  assert.equal(caffeineInFood('Tomate', 200), 0);
  assert.equal(caffeineInFood('Rucola', 100), 0);
  assert.equal(caffeineInFood('Cola koffeinfrei', 330), 0);
});
