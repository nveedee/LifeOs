import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEstimator, toEstimate } from '../src/nutrition/gemini';

const plate = { name: 'Poulet mit Reis', grams: 450, kcal: 620, protein: 45, carbs: 70, fat: 14, sugar: 2 };

test('Schätzung übernehmen, Unsinn verwerfen', () => {
  assert.deepEqual(toEstimate(plate), plate);
  assert.equal(toEstimate({ ...plate, grams: 0 }), null);
  assert.equal(toEstimate({ ...plate, kcal: 9000 }), null);
  assert.equal(toEstimate({ ...plate, protein: 'viel' }), null);
});

test('Foto und Beschreibung gehen an Gemini', async () => {
  let sent: any;
  const estimate = createEstimator('key', 'model', (async (_url: string, init: RequestInit) => {
    sent = JSON.parse(String(init.body));
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(plate) }] } }] });
  }) as typeof fetch);
  assert.deepEqual(await estimate({ description: 'ein Teller', image: 'abc' }), plate);
  assert.equal(sent.contents[0].parts[1].inline_data.data, 'abc');
});
