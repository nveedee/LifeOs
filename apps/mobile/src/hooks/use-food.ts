import type { CanteenDish, Food, FoodEntry, FrequentFood, MealType } from '@lifeos/shared';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { today } from '@/hooks/use-plan';
import { api } from '@/lib/api';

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

export function useEntries() {
  const [frequent, setFrequent] = useState<FrequentFood[]>([]);
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (change?: () => Promise<Response>) => {
    try {
      if (change && !(await change()).ok) throw new Error();
      const res = await request(`/entries?day=${today()}`);
      if (!res.ok) throw new Error();
      setEntries(await res.json());
      const top = await request('/frequent');
      if (top.ok) setFrequent(await top.json());
      setError(null);
      return true;
    } catch {
      setError(change ? 'Nicht gespeichert' : 'Keine Verbindung zur API');
      return false;
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      run();
    }, [run]),
  );

  const add = (foodId: number, grams: number, mealType: MealType) =>
    run(() => request('/entries', 'POST', { day: today(), foodId, grams, mealType }));
  const remove = (id: number) => run(() => request(`/entries/${id}`, 'DELETE'));

  return { entries, frequent, error, add, remove };
}
