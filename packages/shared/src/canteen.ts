/** Ein Mittagsmenü der Kantine; Nährwerte je 100 g, `grams` ist die Standardportion. */
export interface CanteenDish {
  station: string; // z. B. "traditional"
  name: string;
  description: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}
