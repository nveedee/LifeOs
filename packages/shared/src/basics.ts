// Grundnahrungsmittel ohne Barcode. Gerundete Richtwerte je 100 g bzw. 100 ml, nicht gegen eine Nährwerttabelle geprüft.
import type { Food } from './food';

export interface BasicFood {
  key: string;
  name: string;
  category: Food['category'];
  servingGrams: number; // übliche Portion
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar: number;
}

/** Zugesetzter Zucker je 100 g (mit Honig und Saft, ohne ganze Früchte und Milch); was fehlt, hat keinen. */
const SUGAR: Record<string, number> = { whey: 6, tofu: 0.6, rice: 0.1, pasta: 0.6, bread: 4, oats: 1, nuts: 4, fruityogurt: 9, ham: 1, driedmeat: 4, ricecake: 0.5, darvida: 2, toast: 4, gipfeli: 5, muesli: 15, butter: 0.7, jam: 55, peanutbutter: 6, chocolate: 55, farmer: 28, chips: 1, pizza: 3.5, juice: 9, cola: 10.6 };

const basic = (
  key: string,
  name: string,
  servingGrams: number,
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  category: Food['category'] = 'food',
): BasicFood => ({ key, name, category, servingGrams, kcal, protein, carbs, fat, sugar: SUGAR[key] ?? 0 });

export const BASIC_FOODS: BasicFood[] = [
  basic('chicken', 'Pouletbrust, gebraten', 150, 165, 31, 0, 3.6),
  basic('turkey', 'Trutenbrust, gebraten', 150, 147, 30, 0, 2),
  basic('beef', 'Rindshackfleisch, gebraten', 150, 250, 26, 0, 16),
  basic('salmon', 'Lachs, gegart', 130, 206, 22, 0, 13),
  basic('tuna', 'Thon im eigenen Saft', 100, 110, 25, 0, 1),
  basic('eggs', 'Eier (1 Ei ≈ 60 g)', 120, 143, 12.6, 0.7, 9.5),
  basic('quark', 'Magerquark', 250, 67, 12, 4, 0.2),
  basic('skyr', 'Skyr nature', 170, 63, 11, 4, 0.2),
  basic('cottage', 'Hüttenkäse nature', 200, 98, 12, 3, 4),
  basic('whey', 'Proteinpulver (1 Portion ≈ 30 g)', 30, 390, 78, 8, 6, 'supplement'),
  basic('milk', 'Milch 1.5 %', 250, 47, 3.4, 4.9, 1.5, 'drink'),
  basic('cheese', 'Hartkäse', 30, 400, 28, 0, 32),
  basic('tofu', 'Tofu', 150, 125, 13, 2, 7),
  basic('lentils', 'Linsen, gekocht', 200, 116, 9, 20, 0.4),
  basic('rice', 'Reis, gekocht', 200, 130, 2.7, 28, 0.3),
  basic('pasta', 'Teigwaren, gekocht', 200, 158, 5.8, 31, 0.9),
  basic('potato', 'Kartoffeln, gekocht', 250, 87, 1.9, 20, 0.1),
  basic('bread', 'Vollkornbrot', 60, 247, 9, 41, 3.4),
  basic('oats', 'Haferflocken', 60, 370, 13, 60, 7),
  basic('banana', 'Banane', 120, 89, 1.1, 23, 0.3),
  basic('apple', 'Apfel', 150, 52, 0.3, 14, 0.2),
  basic('berries', 'Beeren', 150, 45, 0.9, 10, 0.3),
  basic('vegetables', 'Gemüse gemischt', 200, 35, 2, 6, 0.3),
  basic('nuts', 'Nüsse gemischt', 30, 610, 18, 15, 53, 'snack'),
  basic('oil', 'Olivenöl (1 EL ≈ 10 g)', 10, 884, 0, 0, 100),
  // Znüni, Snacks und was sonst zuhause steht. Portion = ein Stück oder eine Handvoll.
  basic('mandarin', 'Mandarine', 80, 53, 0.8, 13, 0.3),
  basic('orange', 'Orange', 180, 47, 0.9, 12, 0.1),
  basic('grapes', 'Trauben', 150, 69, 0.7, 18, 0.2),
  basic('carrot', 'Rüebli', 100, 41, 0.9, 10, 0.2),
  basic('yogurt', 'Joghurt nature', 180, 63, 3.5, 4.7, 3.5),
  basic('fruityogurt', 'Fruchtjoghurt', 180, 95, 3.3, 14, 2.8),
  basic('mozzarella', 'Mozzarella', 125, 250, 18, 1, 19),
  basic('ham', 'Schinken', 60, 110, 19, 1, 3),
  basic('driedmeat', 'Trockenfleisch', 40, 220, 40, 1, 6, 'snack'),
  basic('ricecake', 'Reiswaffeln (1 Stk ≈ 8 g)', 24, 385, 8, 81, 3, 'snack'),
  basic('darvida', 'Darvida (1 Päckli)', 34, 420, 11, 64, 13, 'snack'),
  basic('toast', 'Toastbrot (1 Scheibe ≈ 25 g)', 50, 265, 8, 49, 4),
  basic('gipfeli', 'Gipfeli', 45, 420, 8, 45, 23, 'snack'),
  basic('muesli', 'Müesli', 60, 370, 10, 63, 7),
  basic('butter', 'Butter', 10, 740, 0.7, 0.7, 82),
  basic('jam', 'Konfitüre', 20, 250, 0.4, 60, 0.1),
  basic('peanutbutter', 'Erdnussbutter', 20, 600, 25, 14, 50),
  basic('chocolate', 'Schokolade (1 Reihe ≈ 20 g)', 20, 540, 7, 57, 31, 'snack'),
  basic('farmer', 'Getreideriegel', 25, 430, 7, 65, 15, 'snack'),
  basic('chips', 'Chips', 30, 540, 6, 52, 34, 'snack'),
  basic('pizza', 'Pizza Margherita', 350, 245, 11, 30, 9),
  basic('juice', 'Orangensaft', 250, 45, 0.7, 10, 0.2, 'drink'),
  basic('cola', 'Cola', 330, 42, 0, 10.6, 0, 'drink'),
];

/** Zum Antippen: eine übliche Portion, mit dem Namen auf dem Knopf. */
export const HOME_FOODS: [key: string, label: string][] = [
  ['banana', '1 Banane'],
  ['apple', '1 Apfel'],
  ['mandarin', '1 Mandarine'],
  ['grapes', 'Trauben'],
  ['carrot', 'Rüebli'],
  ['quark', 'Magerquark'],
  ['skyr', 'Skyr'],
  ['yogurt', 'Joghurt'],
  ['eggs', '2 Eier'],
  ['whey', 'Proteinshake'],
  ['milk', 'Glas Milch'],
  ['bread', 'Vollkornbrot'],
  ['oats', 'Haferflocken'],
  ['cheese', 'Käse'],
  ['ham', 'Schinken'],
  ['driedmeat', 'Trockenfleisch'],
  ['nuts', 'Nüsse'],
  ['darvida', 'Darvida'],
  ['farmer', 'Riegel'],
  ['chocolate', 'Schokolade'],
];
