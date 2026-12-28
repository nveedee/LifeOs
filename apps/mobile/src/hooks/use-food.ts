import type { CanteenDish, Food, FoodEntry, FrequentFood, MealType } from '@lifeos/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { timeNow } from '@/hooks/use-caffeine';
import { today } from '@/hooks/use-plan';
import { api } from '@/lib/api';
import { useRefreshVersion } from '@/lib/refresh';

const request = (path: string, method?: string, body?: object) => api(`/api/nutrition${path}`, method, body);

async function food(res: Response): Promise<Food> {
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

/** null = Produkt unbekannt. */
export async function findProduct(barcode: string): Promise<Food | null> {
  const res = await request(`/product/${barcode}`);
  return res.status === 404 ? null : food(res);
}

export interface Estimate {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar: number;
}

export async function estimateMeal(description: string, image?: string): Promise<Estimate> {
  const res = await request('/estimate', 'POST', { description, image });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? 'Schätzung nicht möglich');
  return body;
}

export const createFood = async (data: object) => food(await request('/foods', 'POST', data));

export const setCategory = async (id: number, category: Food['category']) =>
  food(await request(`/foods/${id}/category`, 'PUT', { category }));

export const addBasic = async (key: string) => food(await request('/foods/basic', 'POST', { key }));

export async function loadFoods(): Promise<Food[]> {
  const res = await request('/foods');
  if (!res.ok) throw new Error();
  return res.json();
}

export type CanteenPlace = 'pionier' | 'axa';

export async function loadCanteen(place: CanteenPlace): Promise<CanteenDish[]> {
  const res = await request(`/canteen?day=${today()}&place=${place}`);
  if (!res.ok) throw new Error();
  return res.json();
}

export const saveDish = async (place: CanteenPlace, station: string) => food(await request('/foods/canteen', 'POST', { day: today(), station, place }));

function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function useEntries() {
  const [before, setBefore] = useState<FoodEntry[]>([]);
  const [frequent, setFrequent] = useState<FrequentFood[]>([]);
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (change?: () => Promise<Response>) => {
    try {
      const saved = change ? (await change()).ok : true;
      const res = await request(`/entries?day=${today()}`);
      if (!res.ok) throw new Error();
      setEntries(await res.json());
      const top = await request('/frequent');
      if (top.ok) setFrequent(await top.json());
      const past = await request(`/entries?day=${yesterday()}`);
      if (past.ok) setBefore(await past.json());
      // Auch nach einem Fehler neu laden, damit sichtbar ist, was schon gespeichert wurde.
      setError(saved ? null : 'Nicht gespeichert');
      return saved;
    } catch {
      setError(change ? 'Nicht gespeichert' : 'Keine Verbindung zur API');
      return false;
    }
  }, []);

  const refresh = useRefreshVersion();
  useFocusEffect(
    useCallback(() => {
      run();
    }, [run, refresh]),
  );

  const add = (foodId: number, grams: number, mealType: MealType) =>
    run(() => request('/entries', 'POST', { day: today(), time: timeNow(), foodId, grams, mealType }));
  /** Eine ganze Mahlzeit auf einmal übernehmen. */
  const repeat = (list: Pick<FoodEntry, 'foodId' | 'grams' | 'mealType'>[]) =>
    run(async () => {
      let res!: Response;
      for (const e of list) {
        res = await request('/entries', 'POST', { day: today(), time: timeNow(), foodId: e.foodId, grams: e.grams, mealType: e.mealType });
        if (!res.ok) break;
      }
      return res;
    });
  const move = (id: number, mealType: MealType) => run(() => request(`/entries/${id}`, 'PUT', { mealType }));
  const remove = (id: number) => run(() => request(`/entries/${id}`, 'DELETE'));

  return { entries, before, frequent, error, add, repeat, move, remove };
}
