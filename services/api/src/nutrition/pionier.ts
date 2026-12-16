// Mittagsmenü im Restaurant Pionier (ZFV). Es gibt keine offizielle Schnittstelle:
// gelesen werden die öffentlichen Menüseiten von food2050. Baut ZFV sie um, muss das hier angepasst werden.
import type { CanteenDish } from '@lifeos/shared';

const BASE = 'https://app.food2050.ch/de';
const WEEK = `${BASE}/v2/zfv/axa-superblock/pionier/mittagsverpflegung/menu/weekly`;
const item = (station: string, day: string) => `${BASE}/zfv/axa-superblock/pionier/items/mittagsverpflegung~${station}/${day}`;

export type Canteen = (day: string) => Promise<CanteenDish[]>;

/** Stationen, für die die Wochenseite an diesem Tag ein Menü verlinkt. */
export const stationsFor = (html: string, day: string) => [
  ...new Set([...html.matchAll(/items\/mittagsverpflegung~([a-z0-9-]+)\/(\d{4}-\d{2}-\d{2})/g)].filter((m) => m[2] === day).map((m) => m[1])),
];

const title = (name: string) => name.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, gap, letter) => gap + letter.toUpperCase());

/** Liest Name, Portion und Nährwerte aus den in der Seite eingebetteten Daten. */
export function parseDish(html: string, station: string): CanteenDish | null {
  const data = [...html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)].map((m) => JSON.parse(m[1]) as string).join('');
  const number = (pattern: string) => {
    const match = data.match(new RegExp(pattern));
    return match ? Math.round(Number(match[1]) * 10) / 10 : NaN;
  };
  const per100 = (field: string) => number(`"${field}":\\{[^{}]*?"amountPer100g":"([0-9.]+)"`);
  const text = '"(?:[^"\\\\]|\\\\.)*"';
  const names = data.match(new RegExp(`"name":(${text}),"description":(${text}|null),"ingredientList"`));
  const dish = {
    station,
    name: names ? title(JSON.parse(names[1])) : '',
    description: names ? (JSON.parse(names[2]) ?? '') : '',
    grams: number('"servingWeight":\\{[^{}]*?"amount":"([0-9.]+)"'),
    kcal: per100('energy'),
    protein: per100('protein'),
    carbs: per100('carbohydrates'),
    fat: per100('fat'),
  };
  const plausible =
    dish.name && dish.grams >= 1 && dish.grams <= 2000 && dish.kcal <= 900 && [dish.protein, dish.carbs, dish.fat].every((v) => v <= 100);
  return plausible ? dish : null;
}

export function createCanteen(fetchPage: typeof fetch = fetch): Canteen {
  const cache = new Map<string, { at: number; dishes: CanteenDish[] }>();
  const load = async (url: string) => {
    const res = await fetchPage(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`food2050 antwortet mit ${res.status}`);
    return res.text();
  };

  return async (day) => {
    const known = cache.get(day);
    if (known && Date.now() - known.at < 30 * 60_000) return known.dishes;
    const stations = stationsFor(await load(WEEK), day);
    const pages = await Promise.all(stations.map(async (s) => parseDish(await load(item(s, day)), s)));
    const dishes = pages.filter((d): d is CanteenDish => d !== null);
    // Menüs vorhanden, aber keines lesbar: dann hat sich die Seite geändert.
    if (stations.length && !dishes.length) throw new Error('Menüseite nicht mehr lesbar');
    if (dishes.length) cache.set(day, { at: Date.now(), dishes });
    return dishes;
  };
}
