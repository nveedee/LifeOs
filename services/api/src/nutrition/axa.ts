// Mittagsmenü im AXA Culinarium Winterthur (SV Group). Es gibt keine offizielle Schnittstelle:
// gelesen wird, was die öffentliche Menüseite sv-gastronomie.ch selbst lädt (anonyme Sitzung, dann Firestore).
// Ändert SV die Seite oder die Schlüssel, muss das hier angepasst werden.
import type { CanteenDish } from '@lifeos/shared';
import type { Canteen } from './pionier';

const API = 'https://apps-live-eu.qnips.com/cons/api';
const APP_KEY = '00981c0f9391630f993c9c2ecdb8b46f67'; // öffentlich im Code der Menüseite
const BRAND = 'svgroupch';
const WEB_KEY = 'AIzaSyDR_h6fX9hBl2I7oy7xjzmYgDxJY2igdls'; // öffentlicher Firebase-Webschlüssel
const MENU = '18279'; // „AXA, Culinarium Museumstrasse, Winterthur / Mittagsmenü“
const DOCS = 'https://firestore.googleapis.com/v1/projects/qnips-sv-group-ch/databases/(default)/documents/Release/de-CH';

type Value = { [key: string]: any };

/** Firestore-REST-Wert in einfaches JSON umwandeln. */
export function plain(v: Value): any {
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, plain(x as Value)]));
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map((x: Value) => plain(x));
  if ('nullValue' in v) return null;
  const raw = Object.values(v)[0];
  return 'integerValue' in v || 'doubleValue' in v ? Number(raw) : raw;
}

/** ISO-Jahr und -Woche, wie sie die Menüseite als Dokumentpfad nutzt. */
export function isoWeek(day: string) {
  const date = new Date(`${day}T00:00:00Z`);
  const weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const year = date.getUTCFullYear();
  const week = Math.ceil(((date.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 + 1) / 7);
  return { year, week };
}

const title = (s: string) => s.trim();
const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const round = (v: number) => Math.round(v * 10) / 10;

/** Gerichte eines Tages aus dem Wochendokument; Produkte ohne verwertbare Nährwerte fallen weg. */
export function dishesFor(week: any, day: string): CanteenDish[] {
  const found = (week?.Days ?? []).find((d: any) => typeof d?.Date === 'string' && d.Date.startsWith(day));
  const dishes: CanteenDish[] = [];
  for (const category of found?.Categories ?? []) {
    for (const p of category?.Products ?? []) {
      const n = p?.NutritionFacts ?? {};
      const dish = {
        station: `${slug(category.Name ?? '')}-${p.Id}`,
        name: title(String(p?.Name ?? '')),
        description: title(String(p?.Teaser ?? p?.Description ?? '')),
        grams: Number(p?.WeightInGrams),
        kcal: round(Number(n.KCalPer100)),
        protein: round(Number(n.ProteinsPer100)),
        carbs: round(Number(n.CarbsPer100)),
        fat: round(Number(n.FatsPer100)),
      };
      const plausible =
        dish.name && dish.grams >= 1 && dish.grams <= 2000 && dish.kcal >= 0 && dish.kcal <= 900 &&
        [dish.protein, dish.carbs, dish.fat].every((v) => v >= 0 && v <= 100);
      if (plausible) dishes.push(dish);
    }
  }
  return dishes;
}

export function createAxaCanteen(fetchPage: typeof fetch = fetch): Canteen {
  const cache = new Map<string, { at: number; dishes: CanteenDish[] }>();
  const headers = { 'Response-Version': 'v3', 'App-Brand': BRAND };
  const json = async (res: Response) => {
    if (!res.ok) throw new Error(`SV antwortet mit ${res.status}`);
    return res.json() as Promise<Value>;
  };

  /** Anonyme Sitzung wie in der Menüseite; das Token reicht für gut eine Stunde. */
  const signIn = async () => {
    const opts = (auth: string) => ({ headers: { ...headers, Authorization: auth }, signal: AbortSignal.timeout(10_000) });
    const identity = await json(await fetchPage(`${API}/NewIdentity`, opts(APP_KEY)));
    const info = await json(await fetchPage(`${API}/FirebaseInfo`, opts(`0${identity.ApiKey}`)));
    const session = await json(
      await fetchPage(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${WEB_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: info.CustomToken, returnSecureToken: true }),
        signal: AbortSignal.timeout(10_000),
      }),
    );
    return String(session.idToken);
  };

  return async (day) => {
    const known = cache.get(day);
    if (known && Date.now() - known.at < 30 * 60_000) return known.dishes;
    const { year, week } = isoWeek(day);
    const token = await signIn();
    const res = await fetchPage(`${DOCS}/Menus/${MENU}/Years/${year}/Weeks/${week}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15_000),
    });
    if (res.status === 404) return []; // Woche noch nicht veröffentlicht
    const doc = (await json(res)) as Value;
    if (!doc.fields?.Days) throw new Error('Menüseite nicht mehr lesbar');
    const dishes = dishesFor(plain({ mapValue: { fields: doc.fields } }), day);
    // Menüs vorhanden, aber keines lesbar: dann hat sich das Format geändert.
    const listed = plain(doc.fields.Days).some((d: any) => d?.Date?.startsWith(day) && d.Categories?.some((c: any) => c.Products?.length));
    if (listed && !dishes.length) throw new Error('Menüseite nicht mehr lesbar');
    if (dishes.length) cache.set(day, { at: Date.now(), dishes });
    return dishes;
  };
}
