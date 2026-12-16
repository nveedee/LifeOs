import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nutrientsFor } from '@lifeos/shared';
import { createClassifier } from '../src/nutrition/gemini';
import { lookupBarcode, toProduct } from '../src/nutrition/openfoodfacts';

test('Nährwerte werden auf die Menge umgerechnet', () => {
  assert.deepEqual(nutrientsFor({ kcal: 539, protein: 6.3, carbs: 57.5, fat: 30.9 }, 30), {
    kcal: 162,
    protein: 1.9,
    carbs: 17.3,
    fat: 9.3,
  });
});

test('Kilojoule werden umgerechnet, ohne Kalorien kein Produkt', () => {
  assert.equal(toProduct('12345678', { product_name: 'X', nutriments: { energy_100g: 418.4 } })?.kcal, 100);
  assert.equal(toProduct('12345678', { product_name: 'X', nutriments: {} }), null);
});

test('unbekannter Barcode ergibt null', async () => {
  assert.equal(await lookupBarcode('12345678', async () => new Response('', { status: 404 })), null);
});

test('Art kommt aus Open Food Facts, Gemini darf nur gültige Werte liefern', async () => {
  const product = (tags: string[]) =>
    toProduct('1', { product_name: 'X', categories_tags: tags, nutriments: { 'energy-kcal_100g': 1 } });
  assert.equal(product(['en:beverages'])?.category, 'drink');
  assert.equal(product(['en:snacks'])?.category, 'snack');
  assert.equal(product([])?.category, 'food');

  const reply = (word: string) =>
    createClassifier('k', 'm', (async () =>
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: word }] } }] }))) as typeof fetch);
  assert.equal(await reply('Snack.\n')({ name: 'Chips', brand: null }), 'snack');
  assert.equal(await reply('keine Ahnung')({ name: 'Chips', brand: null }), null);
});
