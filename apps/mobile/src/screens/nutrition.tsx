import { BASIC_FOODS, HOME_FOODS, macroGoals, type Suggestion, suggestFood, TARGETS, type FoodEntry, type MealType, sumNutrients } from '@lifeos/shared';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AddFood, mealNow } from '@/components/add-food';
import { CanteenMenu } from '@/components/canteen';
import { MacroRings } from '@/components/macro-rings';
import { Plate } from '@/components/plate';
import { Suggestions } from '@/components/suggestions';
import { Screen } from '@/components/screen';
import { Bubble, Button, Card, Heading, Icon, type IconName, shadow } from '@/components/ui';
import { number } from '@/constants/format';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { keepSwipe } from '@/constants/swipe';
import { useEnergy } from '@/hooks/use-energy';
import { addBasic, type CanteenPlace, createFood, type Estimate, useEntries } from '@/hooks/use-food';
import { usePlan } from '@/hooks/use-plan';

const MEALS: [MealType, string, IconName][] = [
  ['breakfast', 'Frühstück', 'weather-sunset-up'],
  ['lunch', 'Mittag', 'weather-sunny'],
  ['snack', 'Snack', 'food-apple-outline'],
  ['dinner', 'Abend', 'weather-night'],
];

interface Toast {
  text: string;
  undo?: () => void;
}

export default function NutritionScreen() {
  const { state, error } = usePlan();
  const food = useEntries();
  const { goal } = useEnergy();
  const [adding, setAdding] = useState<'scan' | 'search' | null>(null);
  const [moving, setMoving] = useState<number | null>(null); // Eintrag, dessen Mahlzeit man gerade ändert
  const [ideas, setIdeas] = useState(false);
  const [plate, setPlate] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [canteen, setCanteen] = useState<CanteenPlace | null>(null);
  const eaten = sumNutrients(food.entries);
  const manual = state?.daily.proteinG ?? 0;
  const protein = Math.round(manual + eaten.protein); // von Hand gezählt + erfasste Lebensmittel

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const addHome = async (key: string, label: string) => {
    const portion = BASIC_FOODS.find((f) => f.key === key)!.servingGrams;
    try {
      const saved = await addBasic(key);
      if (await food.add(saved.id, portion, mealNow())) setToast({ text: `${label} eingetragen` });
    } catch {
      setToast({ text: `${label} nicht gespeichert` });
    }
  };

  // Eine Zeile zum Wischen: zuerst das eigene Übliche, dann was zuhause steht.
  const own = food.frequent.slice(0, 5).map((f) => ({
    label: f.name,
    add: async () => {
      if (await food.add(f.id, f.grams, mealNow())) setToast({ text: `${f.name} eingetragen` });
    },
  }));
  const usual = new Set(own.map((q) => q.label));
  const home = HOME_FOODS.filter(([key]) => !usual.has(BASIC_FOODS.find((f) => f.key === key)!.name)).map(([key, label]) => ({
    label,
    add: () => addHome(key, label),
  }));
  const quick = [...own, ...home];

  // Die Schätzung gilt für die ganze Portion; gespeichert wird sie wie jedes Produkt je 100 g.
  const saveEstimate = async (e: Estimate, factor: number) => {
    const per100 = (v: number) => Math.min(100, Math.round((v / e.grams) * 1000) / 10);
    try {
      const saved = await createFood({
        name: `${e.name} (geschätzt)`,
        kcal: Math.min(900, Math.round((e.kcal / e.grams) * 100)),
        protein: per100(e.protein),
        carbs: per100(e.carbs),
        fat: per100(e.fat),
        sugar: per100(e.sugar),
      });
      const ok = await food.add(saved.id, Math.round(e.grams * factor), mealNow(e.kcal * factor));
      if (ok) setToast({ text: `${e.name} eingetragen` });
      return ok;
    } catch {
      return false;
    }
  };

  const max = macroGoals(goal, TARGETS.proteinG);
  const suggestions = ideas ? suggestFood({ kcal: max.kcal - eaten.kcal, protein: max.protein - protein, sugar: max.sugar - (eaten.sugar ?? 0) }) : [];
  const eatSuggestion = async (s: Suggestion) => {
    try {
      const list = [];
      for (const item of s.items) {
        const saved = await addBasic(item.key);
        list.push({ foodId: saved.id, grams: item.grams, mealType: mealNow() });
      }
      if (await food.repeat(list)) {
        setIdeas(false);
        setToast({ text: 'Eingetragen' });
      }
    } catch {
      setToast({ text: 'Nicht gespeichert' });
    }
  };

  const remove = async (e: FoodEntry) => {
    if (await food.remove(e.id))
      setToast({ text: `${e.name} entfernt`, undo: () => food.add(e.foodId, e.grams, e.mealType) });
  };

  return (
    <Screen
      title="Essen"
      subtitle={`Ziel heute ${number(goal)} kcal`}
      footer={
        toast ? (
          <View style={styles.toast}>
            <Text style={styles.toastText} numberOfLines={1}>
              {toast.text}
            </Text>
            {toast.undo ? (
              <Pressable
                onPress={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                accessibilityRole="button"
                hitSlop={12}
              >
                <Text style={styles.toastAction}>Rückgängig</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null
      }
    >
      {error || food.error ? <Text style={styles.error}>{error ?? food.error}</Text> : null}
      {plate ? <Plate onClose={() => setPlate(false)} onSave={saveEstimate} /> : null}
      {adding ? <AddFood start={adding} onClose={() => setAdding(null)} onAdd={food.add} /> : null}

      <MacroRings eaten={eaten} protein={protein} goal={goal} />
      <Button style={shadow} label={ideas ? 'Vorschläge schliessen' : 'Was soll ich essen?'} icon="lightbulb-on-outline" variant="light" onPress={() => setIdeas((v) => !v)} />
      {ideas ? <Suggestions list={suggestions} onPick={eatSuggestion} /> : null}

      <View style={styles.actions}>
        <Button style={styles.action} label="Foto" icon="camera" onPress={() => setPlate(true)} />
        <Button style={[styles.action, shadow]} label="Scan" icon="barcode-scan" variant="light" onPress={() => setAdding('scan')} />
        <Button style={[styles.action, shadow]} label="Suchen" icon="magnify" variant="light" onPress={() => setAdding('search')} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={keepSwipe} contentContainerStyle={styles.quickRow}>
        {quick.map((q) => (
          <Pressable key={q.label} style={({ pressed }) => [styles.chip, pressed && styles.pressed]} onPress={q.add} accessibilityRole="button" accessibilityLabel={`${q.label} eintragen`}>
            <Text style={styles.pillText}>{q.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.canteens}>
        {(['pionier', 'axa'] as const).map((place) => (
          <Pressable key={place} style={styles.canteen} onPress={() => setCanteen((v) => (v === place ? null : place))} accessibilityRole="button">
            <Icon name="silverware-fork-knife" size={16} color={Colors.textMuted} />
            <Text style={styles.muted}>{canteen === place ? 'Schliessen' : place === 'axa' ? 'AXA-Menü' : 'Pionier-Menü'}</Text>
          </Pressable>
        ))}
      </View>
      {canteen ? (
        <CanteenMenu
          place={canteen}
          onPick={async (f) => {
            if (await food.add(f.id, f.servingGrams!, 'lunch')) {
              setCanteen(null);
              setToast({ text: `${f.name} eingetragen` });
            }
          }}
        />
      ) : null}

      {MEALS.map(([meal, label, icon]) => {
        const list = food.before.filter((e) => e.mealType === meal);
        if (!list.length || food.entries.some((e) => e.mealType === meal)) return null;
        return (
          <Pressable
            key={meal}
            style={({ pressed }) => [styles.repeat, pressed && styles.pressed]}
            onPress={async () => {
              if (await food.repeat(list)) setToast({ text: `${label} wie gestern eingetragen` });
            }}
            accessibilityRole="button"
            accessibilityLabel={`${label} wie gestern eintragen`}
          >
            <Bubble icon={icon} color={Colors.coffee} size={34} />
            <View style={styles.entry}>
              <Text style={styles.quickName}>{label} wie gestern</Text>
              <Text style={styles.small} numberOfLines={1}>
                {list.map((e) => e.name).join(', ')} · {sumNutrients(list).protein} g P
              </Text>
            </View>
            <Icon name="plus-circle" size={28} color={Colors.accent} />
          </Pressable>
        );
      })}

      <Heading>Heute gegessen</Heading>
      {food.entries.length ? (
        MEALS.map(([meal, label, icon]) => {
          const list = food.entries.filter((e) => e.mealType === meal);
          if (!list.length) return null;
          const sum = sumNutrients(list);
          return (
            <Card key={meal}>
              <View style={styles.between}>
                <View style={styles.mealHead}>
                  <Bubble icon={icon} color={Colors.coffee} size={34} />
                  <Text style={styles.meal}>{label}</Text>
                </View>
                <Text style={styles.muted}>
                  {sum.kcal} kcal · {sum.protein} g P
                </Text>
              </View>
              {list.map((e) => (
                <View key={e.id} style={styles.item}>
                <View style={styles.row}>
                  <Pressable style={styles.entry} onPress={() => setMoving(moving === e.id ? null : e.id)} accessibilityRole="button" accessibilityLabel={`Mahlzeit von ${e.name} ändern`}>
                    <Text style={styles.label} numberOfLines={1}>
                      {e.name}
                    </Text>
                    <Text style={styles.small}>
                      {e.grams} g · {e.kcal} kcal · {e.protein} g Protein
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => remove(e)} accessibilityRole="button" accessibilityLabel={`${e.name} entfernen`} hitSlop={10}>
                    <Icon name="trash-can-outline" size={22} color={Colors.textMuted} />
                  </Pressable>
                </View>
                {moving === e.id ? (
                  <View style={styles.moves}>
                    {MEALS.map(([id, name]) => (
                      <Pressable
                        key={id}
                        style={[styles.move, id === e.mealType && styles.moveOn]}
                        onPress={async () => {
                          if (await food.move(e.id, id)) setMoving(null);
                        }}
                        accessibilityRole="button"
                      >
                        <Text style={[styles.small, id === e.mealType && styles.moveTextOn]}>{name}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                </View>
              ))}
            </Card>
          );
        })
      ) : (
        <Card>
          <Text style={styles.muted}>Noch nichts erfasst. Scanne ein Produkt oder such nach Poulet, Reis oder Quark.</Text>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  mealHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  error: { color: Colors.accent, fontSize: 14 },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1, minHeight: 60 },
  muted: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
  small: { color: Colors.textMuted, fontSize: 13 },
  pillText: { color: Colors.text, fontSize: 14, fontWeight: '600' },
  repeat: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 14 },
  quickRow: { gap: Spacing.sm },
  canteens: { flexDirection: 'row', justifyContent: 'center', gap: 28 },
  canteen: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 },
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: Colors.surface, justifyContent: 'center' },
  quickName: { flex: 1, color: Colors.text, fontSize: 15, fontWeight: '600' },
  pressed: { opacity: 0.5 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meal: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  entry: { flex: 1, gap: 2 },
  label: { color: Colors.text, fontSize: 16 },
  item: { gap: 8 },
  moves: { flexDirection: 'row', gap: 6 },
  move: { flex: 1, minHeight: 36, borderRadius: 18, backgroundColor: Colors.fill, alignItems: 'center', justifyContent: 'center' },
  moveOn: { backgroundColor: Colors.text },
  moveTextOn: { color: Colors.surface },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.text, borderRadius: Radius.md, padding: Spacing.md },
  toastText: { flex: 1, color: Colors.surface, fontSize: 15 },
  toastAction: { color: '#FF8A80', fontSize: 15, fontWeight: '700' },
});
