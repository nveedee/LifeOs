/** Nährwerte je 100 g (bei Getränken je 100 ml). */
export interface Nutrients {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar?: number; // fehlt, wenn unbekannt
}

export interface Food extends Nutrients {
  id: number;
  name: string;
  brand: string | null;
  barcode: string | null;
  servingGrams: number;
  category: 'food' | 'drink' | 'snack' | 'supplement';
}

/** Häufig Gegessenes mit der zuletzt verwendeten Menge. */
export interface FrequentFood extends Food {
  grams: number;
  times: number;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/** Gegessene Portion; die Nährwerte gelten für die Menge in `grams`. */
export interface FoodEntry extends Nutrients {
  id: number;
  foodId: number;
  name: string;
  grams: number;
  mealType: MealType;
}

export function nutrientsFor(per100: Nutrients, grams: number): Nutrients {
  const scale = (v: number) => Math.round(((v * grams) / 100) * 10) / 10;
  return {
    kcal: Math.round((per100.kcal * grams) / 100),
    protein: scale(per100.protein),
    carbs: scale(per100.carbs),
    fat: scale(per100.fat),
    ...(per100.sugar === undefined ? null : { sugar: scale(per100.sugar) }),
  };
}

export function sumNutrients(items: Nutrients[]): Nutrients {
  const sum = (key: keyof Nutrients) => Math.round(items.reduce((total, item) => total + (item[key] ?? 0), 0));
  return { kcal: sum('kcal'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat'), sugar: sum('sugar') };
}
