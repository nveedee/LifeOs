// Produktdaten von Open Food Facts (https://world.openfoodfacts.org), frei nutzbar unter ODbL.
import type { Food } from '@lifeos/shared';

export type ProductData = Omit<Food, 'id'>;

const number = (v: unknown) => {
  const n = Number(v);
  return v !== null && v !== '' && Number.isFinite(n) && n >= 0 ? n : null;
};

/** null = Produkt unbekannt oder ohne Kalorienangabe. */
/** Art anhand der Kategorien von Open Food Facts. */
function categoryFromTags(tags: unknown): ProductData['category'] {
  const has = (...wanted: string[]) => Array.isArray(tags) && wanted.some((t) => tags.includes(`en:${t}`));
  if (has('dietary-supplements', 'bodybuilding-supplements', 'protein-powders')) return 'supplement';
  if (has('beverages')) return 'drink';
  if (has('snacks', 'sweet-snacks', 'salty-snacks', 'confectioneries', 'biscuits-and-cakes')) return 'snack';
  return 'food';
}

export function toProduct(barcode: string, product: any): ProductData | null {
  const n = product?.nutriments ?? {};
  const kilojoule = number(n['energy_100g']);
  const kcal = number(n['energy-kcal_100g']) ?? (kilojoule === null ? null : kilojoule / 4.184);
  const name = String(product?.product_name_de || product?.product_name || '').trim();
  if (!name || kcal === null) return null;
  return {
    name,
    brand: String(product.brands ?? '').split(',')[0].trim() || null,
    barcode,
    category: categoryFromTags(product.categories_tags),
    servingGrams: number(product.serving_quantity) || 100,
    kcal: Math.round(kcal),
    protein: number(n['proteins_100g']) ?? 0,
    carbs: number(n['carbohydrates_100g']) ?? 0,
    fat: number(n['fat_100g']) ?? 0,
    sugar: number(n['sugars_100g']) ?? undefined,
  };
}

export async function lookupBarcode(barcode: string, fetchFn: typeof fetch = fetch): Promise<ProductData | null> {
  const fields = 'product_name,product_name_de,brands,serving_quantity,nutriments,categories_tags';
  const res = await fetchFn(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=${fields}`, {
    headers: { 'User-Agent': 'LIFEOS/0.1' },
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Open Food Facts antwortet mit ${res.status}`);
  const body = (await res.json()) as { product?: unknown };
  return toProduct(barcode, body.product);
}
