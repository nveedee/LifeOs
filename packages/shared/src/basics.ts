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
}

const basic = (
  key: string,
  name: string,
  servingGrams: number,
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  category: Food['category'] = 'food',
): BasicFood => ({ key, name, category, servingGrams, kcal, protein, carbs, fat });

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
];
