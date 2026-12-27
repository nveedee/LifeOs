import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suggestFood } from '@lifeos/shared';

test('Vorschläge passen ins Budget, liefern Protein und wiederholen nichts', () => {
  const list = suggestFood({ kcal: 900, protein: 80, sugar: 53 });
  assert.equal(list.length, 3);
  assert.ok(list.every((s) => s.kcal <= 600));
  assert.ok(list[0].protein >= 35);
  const keys = list.flatMap((s) => s.items.map((i) => i.key));
  assert.equal(new Set(keys).size, keys.length);
});

test('Ohne Budget gibt es keine Vorschläge, ohne Zucker-Rest nichts Süsses', () => {
  assert.deepEqual(suggestFood({ kcal: 10, protein: 50, sugar: 53 }), []);
  const keys = suggestFood({ kcal: 500, protein: 40, sugar: 0 }).flatMap((s) => s.items.map((i) => i.key));
  assert.ok(!keys.includes('chocolate') && !keys.includes('whey'));
});
