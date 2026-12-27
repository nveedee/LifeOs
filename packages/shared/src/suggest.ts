// "Was soll ich essen?": kleine Kombinationen aus dem, was zuhause steht. Feste Regeln, keine KI.
import { BASIC_FOODS, type BasicFood, HOME_FOODS } from './basics';
import { nutrientsFor, sumNutrients } from './food';

/** Aus jeder Gruppe höchstens eines, sonst entstehen Vorschläge wie Quark mit Skyr. */
const GROUPS: string[][] = [
  ['quark', 'skyr', 'yogurt'],
  ['banana', 'apple', 'mandarin', 'grapes', 'carrot'],
  ['eggs', 'cheese', 'ham', 'driedmeat'],
  ['bread', 'darvida', 'oats'],
  ['whey'],
  ['milk'],
  ['nuts', 'chocolate', 'farmer'],
];
const group = (key: string) => GROUPS.findIndex((g) => g.includes(key));

// Süss und salzig kommen nicht in denselben Vorschlag; Milch passt zu beidem.
const SWEET = ['quark', 'skyr', 'yogurt', 'whey', 'oats', 'banana', 'apple', 'mandarin', 'grapes', 'chocolate', 'farmer'];
const SAVOURY = ['eggs', 'cheese', 'ham', 'driedmeat', 'bread', 'darvida', 'carrot'];
const fits = (keys: string[]) => !(keys.some((k) => SWEET.includes(k)) && keys.some((k) => SAVOURY.includes(k)));

export interface Suggestion {
  items: { key: string; label: string; grams: number }[];
  kcal: number;
  protein: number;
}

/** Eine Mahlzeit, nicht der ganze Rest des Tages. */
const MEAL_KCAL = 600;

export function suggestFood(left: { kcal: number; protein: number; sugar: number }, count = 3): Suggestion[] {
  const limit = Math.min(left.kcal, MEAL_KCAL);
  const foods = HOME_FOODS.map(([key, label]) => ({ label, food: BASIC_FOODS.find((f) => f.key === key) as BasicFood }));
  const combos: (typeof foods)[] = [];
  foods.forEach((a, i) => {
    combos.push([a]);
    foods.slice(i + 1).forEach((b, j) => {
      combos.push([a, b]);
      foods.slice(i + j + 2).forEach((c) => combos.push([a, b, c]));
    });
  });

  const rated = combos
    .filter((c) => new Set(c.map((x) => group(x.food.key))).size === c.length && fits(c.map((x) => x.food.key)))
    .map((c) => {
      const sum = sumNutrients(c.map((x) => nutrientsFor(x.food, x.food.servingGrams)));
      // Protein zählt, Kalorien kosten; jede zusätzliche Zutat macht Aufwand.
      const value = Math.min(sum.protein, Math.max(0, left.protein)) - sum.kcal / 40 - c.length;
      return { c, sum, value };
    })
    .filter((r) => r.sum.kcal <= limit && (r.sum.sugar ?? 0) <= Math.max(0, left.sugar))
    .sort((a, b) => b.value - a.value);

  // Die Vorschläge sollen sich unterscheiden: keine Zutat zweimal.
  const used = new Set<string>();
  const result: Suggestion[] = [];
  for (const { c, sum } of rated) {
    if (result.length === count) break;
    if (c.some((x) => used.has(x.food.key))) continue;
    c.forEach((x) => used.add(x.food.key));
    result.push({ items: c.map((x) => ({ key: x.food.key, label: x.label, grams: x.food.servingGrams })), kcal: sum.kcal, protein: sum.protein });
  }
  return result;
}
