import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseKcal } from '@lifeos/shared';

test('Verbrauch ohne Training nach Mifflin-St Jeor', () => {
  assert.equal(baseKcal(73), 2370);
  assert.equal(baseKcal(null), 2370);
  assert.equal(baseKcal(80), 2470);
});
