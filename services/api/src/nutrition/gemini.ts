// Ordnet ein Produkt mit der Gemini-API ein (nur Name und Marke werden gesendet).
import type { Food } from '@lifeos/shared';

export type Classify = (product: { name: string; brand: string | null }) => Promise<Food['category'] | null>;

const CATEGORIES: Food['category'][] = ['drink', 'snack', 'food', 'supplement'];

export function createClassifier(apiKey: string, model = 'gemini-3.5-flash-lite', fetchFn: typeof fetch = fetch): Classify {
  return async ({ name, brand }) => {
    const prompt = `Ordne dieses Produkt ein. Antworte mit genau einem Wort: drink, snack, food oder supplement.
Produkt: ${name}${brand ? ` (Marke ${brand})` : ''}`;
    const res = await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) throw new Error(`Gemini antwortet mit ${res.status}`);
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const answer = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim().toLowerCase() ?? '';
    return CATEGORIES.find((c) => answer.replace(/[^a-z]/g, '') === c) ?? null;
  };
}

/** Geschätzte Werte für die ganze Portion, nicht je 100 g. */
export interface Estimate {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar: number;
}

export type EstimateMeal = (meal: { description: string; image?: string }) => Promise<Estimate | null>;

/** Antwort prüfen: nur plausible Zahlen übernehmen. */
export function toEstimate(answer: any): Estimate | null {
  const name = typeof answer?.name === 'string' ? answer.name.trim().slice(0, 100) : '';
  const grams = Math.round(Number(answer?.grams));
  if (!name || !(grams >= 1 && grams <= 3000)) return null;
  const values = ['kcal', 'protein', 'carbs', 'fat', 'sugar'].map((key) => Number(answer[key]));
  const [kcal, protein, carbs, fat, sugar] = values.map((v) => Math.round(v * 10) / 10);
  // Je 100 g kann nichts mehr als 900 kcal bzw. 100 g enthalten.
  if (!values.every((v) => v >= 0) || kcal > grams * 9 || [protein, carbs, fat, sugar].some((v) => v > grams)) return null;
  return { name, grams, kcal: Math.round(kcal), protein, carbs, fat, sugar };
}

/** Schätzt eine Mahlzeit aus Beschreibung und optional einem Foto (beides geht an Google). */
export function createEstimator(apiKey: string, model = 'gemini-3.5-flash-lite', fetchFn: typeof fetch = fetch): EstimateMeal {
  return async ({ description, image }) => {
    const prompt = `Schätze die Nährwerte der ganzen abgebildeten oder beschriebenen Portion.
Antworte nur mit JSON: {"name": kurzer deutscher Name, "grams": Gesamtgewicht, "kcal": Zahl, "protein": g, "carbs": g, "fat": g, "sugar": g zugesetzter Zucker}.
Denk an Öl, Butter und Sauce. Wenn kein Essen erkennbar ist, setze "grams" auf 0.
Beschreibung: ${description || '(keine)'}`;
    const res = await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, ...(image ? [{ inline_data: { mime_type: 'image/jpeg', data: image } }] : [])] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`Gemini antwortet mit ${res.status}`);
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    return toEstimate(JSON.parse(text));
  };
}
