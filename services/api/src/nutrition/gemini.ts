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
