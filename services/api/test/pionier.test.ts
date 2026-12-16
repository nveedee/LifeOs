import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCanteen, parseDish, stationsFor } from '../src/nutrition/pionier';

const stat = (per100: string) => ({ amountPer100g: per100, unit: 'g', amountTotal: '0' });
const page = (data: object) => `<script>self.__next_f.push([1,${JSON.stringify(JSON.stringify(data))}])</script>`;
const dish = page({
  servingWeight: { amount: '400', unit: 'g' },
  energy: stat('150.44'),
  fat: stat('5'),
  carbohydrates: stat('20'),
  protein: stat('7.25'),
  name: 'TEST GERICHT',
  description: 'mit "Sauce"',
  ingredientList: 'x',
});
const week = '<a href="/items/mittagsverpflegung~global/2030-01-07">a</a><a href="/items/mittagsverpflegung~chefs-choice/2030-01-08">b</a>';

test('Menüseite liefert Name, Portion und Nährwerte je 100 g', () => {
  assert.deepEqual(parseDish(dish, 'global'), {
    station: 'global',
    name: 'Test Gericht',
    description: 'mit "Sauce"',
    grams: 400,
    kcal: 150.4,
    protein: 7.3,
    carbs: 20,
    fat: 5,
  });
  assert.equal(parseDish('<p>umgebaut</p>', 'global'), null);
});

test('nur die Menüs des gefragten Tages werden geladen', async () => {
  assert.deepEqual(stationsFor(week, '2030-01-08'), ['chefs-choice']);
  const urls: string[] = [];
  const canteen = createCanteen((async (url: string) => {
    urls.push(url);
    return new Response(url.includes('/weekly') ? week : dish);
  }) as typeof fetch);
  assert.equal((await canteen('2030-01-07'))[0].name, 'Test Gericht');
  await canteen('2030-01-07'); // zweiter Aufruf kommt aus dem Zwischenspeicher
  assert.equal(urls.length, 2);
  assert.deepEqual(await canteen('2030-01-12'), []);
});

test('unlesbare Menüseite ist ein Fehler', async () => {
  const canteen = createCanteen((async (url: string) => new Response(url.includes('/weekly') ? week : '')) as typeof fetch);
  await assert.rejects(canteen('2030-01-07'));
});
