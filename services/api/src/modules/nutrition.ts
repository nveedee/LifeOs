import { BASIC_FOODS, caffeineInFood } from '@lifeos/shared';
import type { Pool } from '@lifeos/database';
import express, { Router } from 'express';
import type { Classify, EstimateMeal } from '../nutrition/gemini';
import { lookupBarcode } from '../nutrition/openfoodfacts';
import { createAxaCanteen } from '../nutrition/axa';
import { type Canteen, createCanteen } from '../nutrition/pionier';
import type { ApiModule } from './placeholder';

const FOOD = `id::int, name, brand, barcode, serving_grams::float8 AS "servingGrams",
  kcal::float8, protein_g::float8 AS protein, carbs_g::float8 AS carbs, fat_g::float8 AS fat, coalesce(sugar_g, 0)::float8 AS sugar, category`;

const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'];
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isBarcode = (v: unknown): v is string => typeof v === 'string' && /^\d{6,14}$/.test(v);
const inRange = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && v >= min && v <= max;

export function createNutritionModule(pool?: Pool, classify?: Classify, lookup = lookupBarcode, canteens: Record<string, Canteen> = { pionier: createCanteen(), axa: createAxaCanteen() }, estimate?: EstimateMeal): ApiModule {
  const router = Router();

  router.get('/status', (_req, res) => {
    res.json({ module: 'nutrition', status: pool ? 'ready' : 'no_database' });
  });

  router.use((_req, res, next) => {
    if (pool) return next();
    res.status(503).json({ error: 'Keine Datenbank' });
  });
  const invalid = (res: express.Response) => void res.status(400).json({ error: 'Ungültige Eingabe' });

  const insertFood = (f: any) =>
    pool!.query(
      `INSERT INTO foods (name, brand, barcode, serving_grams, kcal, protein_g, carbs_g, fat_g, category, sugar_g)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (barcode) DO UPDATE SET name = EXCLUDED.name, kcal = EXCLUDED.kcal, protein_g = EXCLUDED.protein_g,
         carbs_g = EXCLUDED.carbs_g, fat_g = EXCLUDED.fat_g, sugar_g = coalesce(EXCLUDED.sugar_g, foods.sugar_g)
       RETURNING ${FOOD}`,
      [f.name, f.brand, f.barcode, f.servingGrams, f.kcal, f.protein, f.carbs, f.fat, f.category, f.sugar ?? null],
    );

  // Eigene, grössere Grenze nur für das Foto. Gespeichert wird hier nichts.
  router.post('/estimate', express.json({ limit: '4mb' }), async (req, res) => {
    const { description, image } = req.body ?? {};
    const text = typeof description === 'string' ? description.trim().slice(0, 300) : '';
    const photo = typeof image === 'string' && /^[A-Za-z0-9+/=]+$/.test(image) ? image : undefined;
    if (!text && !photo) return invalid(res);
    if (!estimate) return void res.status(503).json({ error: 'Schätzen geht nur mit Gemini-Schlüssel (online)' });
    try {
      const result = await estimate({ description: text, image: photo });
      if (!result) return void res.status(422).json({ error: 'Kein Essen erkannt. Beschreib es kurz.' });
      res.json(result);
    } catch (err) {
      console.error('Gemini:', (err as Error).message);
      res.status(502).json({ error: 'Schätzung gerade nicht möglich' });
    }
  });

  router.use(express.json());

  router.get('/frequent', async (_req, res) => {
    const { rows } = await pool!.query(
      `SELECT f.*, u.times, u.grams
       FROM (SELECT ${FOOD} FROM foods) f
       JOIN (SELECT food_id::int AS id, count(*)::int AS times, max(id) AS latest,
                    (array_agg(grams ORDER BY id DESC))[1]::float8 AS grams
             FROM food_entries GROUP BY food_id) u USING (id)
       ORDER BY u.times DESC, u.latest DESC LIMIT 8`,
    );
    res.json(rows);
  });

  // Zuerst die eigene Datenbank, sonst Open Food Facts (und dann speichern).
  router.get('/product/:barcode', async (req, res) => {
    const { barcode } = req.params;
    if (!isBarcode(barcode)) return invalid(res);
    const known = await pool!.query(`SELECT ${FOOD} FROM foods WHERE barcode = $1`, [barcode]);
    if (known.rows[0]) return void res.json(known.rows[0]);
    let product;
    try {
      product = await lookup(barcode);
    } catch (err) {
      console.error('Produktsuche fehlgeschlagen:', (err as Error).message);
      return void res.status(502).json({ error: 'Open Food Facts nicht erreichbar' });
    }
    if (!product) return void res.status(404).json({ error: 'Produkt nicht gefunden' });
    res.json((await insertFood({ ...product, category: (await classify?.(product).catch((err: Error) => void console.error('Gemini:', err.message))) ?? product.category })).rows[0]);
  });

  // Eigenes Produkt, wenn Open Food Facts es nicht kennt.
  router.post('/foods', async (req, res) => {
    const b = req.body;
    const name = typeof b?.name === 'string' ? b.name.trim().slice(0, 120) : '';
    if (!name || !inRange(b.kcal, 0, 900) || ![b.protein, b.carbs, b.fat].every((v) => inRange(v, 0, 100)))
      return invalid(res);
    const barcode = isBarcode(b.barcode) ? b.barcode : null;
    res.json((await insertFood({ ...b, sugar: inRange(b.sugar, 0, 100) ? b.sugar : null, name, barcode, brand: null, servingGrams: 100, category: 'food' })).rows[0]);
  });

  // Falsch eingeordnet: Art von Hand setzen; sie bleibt beim Produkt gespeichert.
  router.put('/foods/:id/category', async (req, res) => {
    const id = Number(req.params.id);
    const category = req.body?.category;
    if (!Number.isInteger(id) || id < 1 || !['food', 'drink', 'snack', 'supplement'].includes(category)) return invalid(res);
    const { rows } = await pool!.query(`UPDATE foods SET category = $2 WHERE id = $1 RETURNING ${FOOD}`, [id, category]);
    if (!rows[0]) return void res.status(404).json({ error: 'Produkt nicht gefunden' });
    res.json(rows[0]);
  });

  // Heutige Menüs der Kantinen (Pionier, AXA Winterthur).
  const PLACES: Record<string, string> = { pionier: 'Pionier', axa: 'AXA' };
  const menu = async (place: unknown, day: string, res: express.Response) => {
    const key = place ?? 'pionier';
    if (typeof key !== 'string' || !canteens[key]) return void invalid(res);
    try {
      return await canteens[key](day);
    } catch (err) {
      console.error(`${PLACES[key]}-Menü:`, (err as Error).message);
      res.status(502).json({ error: 'Menü nicht abrufbar' });
      return null;
    }
  };
  router.get('/canteen', async (req, res) => {
    const { day, place } = req.query;
    if (!isDay(day)) return invalid(res);
    const dishes = await menu(place, day, res);
    if (dishes) res.json(dishes);
  });

  // Menü als Lebensmittel übernehmen. Ändert sich das Rezept, entsteht ein neues, alte Einträge bleiben richtig.
  router.post('/foods/canteen', async (req, res) => {
    const { day, station, place } = req.body ?? {};
    if (!isDay(day)) return invalid(res);
    const dishes = await menu(place, day, res);
    if (!dishes) return;
    const dish = dishes.find((d) => d.station === station);
    if (!dish) return void res.status(404).json({ error: 'Menü nicht gefunden' });
    const name = `${dish.name} (${PLACES[place ?? 'pionier']})`;
    const known = await pool!.query(
      `SELECT ${FOOD} FROM foods WHERE barcode IS NULL AND name = $1 AND kcal = $2 AND protein_g = $3 AND serving_grams = $4 LIMIT 1`,
      [name, dish.kcal, dish.protein, dish.grams],
    );
    res.json(known.rows[0] ?? (await insertFood({ ...dish, name, brand: null, barcode: null, servingGrams: dish.grams, category: 'food' })).rows[0]);
  });

  // Alle gespeicherten Produkte für die Suche.
  router.get('/foods', async (_req, res) => {
    const { rows } = await pool!.query(`SELECT ${FOOD} FROM foods ORDER BY lower(name) LIMIT 500`);
    res.json(rows);
  });

  // Grundnahrungsmittel beim ersten Gebrauch übernehmen.
  router.post('/foods/basic', async (req, res) => {
    const basic = BASIC_FOODS.find((f) => f.key === req.body?.key);
    if (!basic) return invalid(res);
    const known = await pool!.query(`SELECT ${FOOD} FROM foods WHERE barcode IS NULL AND name = $1 LIMIT 1`, [basic.name]);
    res.json(known.rows[0] ?? (await insertFood({ ...basic, brand: null, barcode: null })).rows[0]);
  });

  router.get('/entries', async (req, res) => {
    const { day } = req.query;
    if (!isDay(day)) return invalid(res);
    const { rows } = await pool!.query(
      `SELECT e.id::int, f.id::int AS "foodId", f.name, e.grams::float8, e.meal_type AS "mealType",
              round(f.kcal * e.grams / 100)::float8 AS kcal,
              round(f.protein_g * e.grams / 100, 1)::float8 AS protein,
              round(f.carbs_g * e.grams / 100, 1)::float8 AS carbs,
              round(f.fat_g * e.grams / 100, 1)::float8 AS fat,
              round(coalesce(f.sugar_g, 0) * e.grams / 100, 1)::float8 AS sugar
       FROM food_entries e JOIN foods f ON f.id = e.food_id
       WHERE e.eaten_at::date = $1 ORDER BY e.id`,
      [day],
    );
    res.json(rows);
  });

  router.post('/entries', async (req, res) => {
    const b = req.body;
    if (!isDay(b?.day) || !Number.isInteger(b.foodId) || !inRange(b.grams, 1, 5000) || !MEALS.includes(b.mealType))
      return invalid(res);
    const { rows } = await pool!.query(
      `WITH entry AS (
         INSERT INTO food_entries (food_id, eaten_at, meal_type, grams)
         SELECT id, $2::date + time '12:00', $3, $4 FROM foods WHERE id = $1 RETURNING id
       )
       SELECT entry.id, concat_ws(' ', f.brand, f.name) AS title FROM entry, foods f WHERE f.id = $1`,
      [b.foodId, b.day, b.mealType, b.grams],
    );
    // Koffeinhaltige Getränke zählen gleich beim Koffein mit, mit der Uhrzeit des Geräts.
    const mg = rows[0] ? caffeineInFood(rows[0].title, b.grams) : 0;
    if (mg && typeof b.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(b.time)) {
      await pool!.query(
        `INSERT INTO caffeine_entries (day, time, mg, label, food_entry_id)
         SELECT $1, $2, $3, left(f.name, 40), $4 FROM foods f WHERE f.id = $5`,
        [b.day, b.time, mg, rows[0].id, b.foodId],
      );
    }
    res.status(204).end();
  });

  router.put('/entries/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || !MEALS.includes(req.body?.mealType)) return invalid(res);
    await pool!.query('UPDATE food_entries SET meal_type = $2 WHERE id = $1', [id, req.body.mealType]);
    res.status(204).end();
  });

  router.delete('/entries/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return invalid(res);
    await pool!.query('DELETE FROM food_entries WHERE id = $1', [id]);
    res.status(204).end();
  });

  return { name: 'nutrition', router };
}
