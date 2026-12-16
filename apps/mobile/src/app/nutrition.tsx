import { BASIC_FOODS, type FoodEntry, type MealType, nutrientsFor, sumNutrients, TARGETS } from '@lifeos/shared';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AddFood, CATEGORY_LABELS, mealNow } from '@/components/add-food';
import { Screen } from '@/components/screen';
import { Button, Card, Heading, Icon, ProgressBar } from '@/components/ui';
import { number } from '@/constants/format';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useEntries } from '@/hooks/use-food';
import { usePlan } from '@/hooks/use-plan';

const MEALS: [MealType, string][] = [
  ['breakfast', 'Frühstück'],
  ['lunch', 'Mittag'],
  ['snack', 'Snack'],
  ['dinner', 'Abend'],
];

/** Drei proteinreiche Ideen, um die Lücke zu schliessen. */
const IDEAS = ['quark', 'chicken', 'whey'].map((key) => BASIC_FOODS.find((f) => f.key === key)!);

interface Toast {
  text: string;
  undo?: () => void;
}

export default function NutritionScreen() {
  const { state, error, save } = usePlan();
  const food = useEntries();
  const [adding, setAdding] = useState<'scan' | 'search' | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const eaten = sumNutrients(food.entries);
  const manual = state?.daily.proteinG ?? 0;
  const protein = Math.round(manual + eaten.protein); // von Hand gezählt + erfasste Lebensmittel
  const open = Math.max(0, TARGETS.proteinG - protein);
  const adjust = (grams: number) => state && save('daily', { ...state.daily, proteinG: Math.max(0, manual + grams) });

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const remove = async (e: FoodEntry) => {
    if (await food.remove(e.id))
      setToast({ text: `${e.name} entfernt`, undo: () => food.add(e.foodId, e.grams, e.mealType) });
  };

  return (
    <Screen
      title="Essen"
      subtitle={`${number(eaten.kcal)} kcal erfasst`}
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
      {adding ? <AddFood start={adding} onClose={() => setAdding(null)} onAdd={food.add} /> : null}

      <View style={styles.actions}>
        <Button style={styles.action} label="Scannen" icon="barcode-scan" onPress={() => setAdding('scan')} />
        <Button style={styles.action} label="Suchen" icon="magnify" variant="soft" onPress={() => setAdding('search')} />
      </View>

      <Card>
        <Text style={styles.big}>
          {protein}
          <Text style={styles.bigUnit}> / {TARGETS.proteinG} g Protein</Text>
        </Text>
        <ProgressBar value={protein / TARGETS.proteinG} color={open ? Colors.accent : Colors.good} />
        <Text style={styles.muted}>
          {open
            ? `Noch ${open} g, z. B. ${IDEAS.map((f) => `${f.servingGrams} g ${f.name.split(/[ ,]/)[0]} (${Math.round(nutrientsFor(f, f.servingGrams).protein)} g)`).join(' · ')}`
            : 'Ziel erreicht.'}
        </Text>
        <View style={styles.adjust}>
          <Text style={[styles.muted, styles.adjustLabel]}>Ohne Erfassen</Text>
          {[-10, 10, 30].map((g) => (
            <Pressable key={g} style={styles.pill} onPress={() => adjust(g)} accessibilityRole="button">
              <Text style={styles.pillText}>{g > 0 ? `+${g}` : `−${-g}`} g</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {food.frequent.length ? (
        <>
          <Heading aside="Antippen zum Eintragen">Oft bei dir</Heading>
          <View style={styles.grid}>
            {food.frequent.map((f) => (
              <Pressable
                key={f.id}
                style={({ pressed }) => [styles.quick, pressed && styles.pressed]}
                onPress={async () => {
                  if (await food.add(f.id, f.grams, mealNow())) setToast({ text: `${f.name} eingetragen` });
                }}
                accessibilityRole="button"
                accessibilityLabel={`${f.name} eintragen`}
              >
                <View style={styles.quickHead}>
                  <Text style={styles.quickName} numberOfLines={2}>
                    {f.name}
                  </Text>
                  <Icon name="plus-circle" size={24} color={Colors.accent} />
                </View>
                <Text style={styles.small}>
                  {CATEGORY_LABELS[f.category]} · {f.grams} {f.category === 'drink' ? 'ml' : 'g'} ·{' '}
                  {nutrientsFor(f, f.grams).kcal} kcal
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      <Heading>Heute gegessen</Heading>
      {food.entries.length ? (
        MEALS.map(([meal, label]) => {
          const list = food.entries.filter((e) => e.mealType === meal);
          if (!list.length) return null;
          const sum = sumNutrients(list);
          return (
            <Card key={meal}>
              <View style={styles.between}>
                <Text style={styles.meal}>{label}</Text>
                <Text style={styles.muted}>
                  {sum.kcal} kcal · {sum.protein} g P
                </Text>
              </View>
              {list.map((e) => (
                <View key={e.id} style={styles.row}>
                  <View style={styles.entry}>
                    <Text style={styles.label} numberOfLines={1}>
                      {e.name}
                    </Text>
                    <Text style={styles.small}>
                      {e.grams} g · {e.kcal} kcal · {e.protein} g Protein
                    </Text>
                  </View>
                  <Pressable onPress={() => remove(e)} accessibilityRole="button" accessibilityLabel={`${e.name} entfernen`} hitSlop={10}>
                    <Icon name="trash-can-outline" size={22} color={Colors.textMuted} />
                  </Pressable>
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
      {food.entries.length ? (
        <Text style={[styles.muted, styles.totals]}>
          Total: Kohlenhydrate {eaten.carbs} g · Fett {eaten.fat} g
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: Colors.accent, fontSize: 14 },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1, minHeight: 60 },
  big: { color: Colors.text, fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'] },
  bigUnit: { color: Colors.textMuted, fontSize: 17, fontWeight: '500' },
  muted: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
  small: { color: Colors.textMuted, fontSize: 13 },
  adjust: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  adjustLabel: { flex: 1 },
  pill: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: Colors.fill, justifyContent: 'center' },
  pillText: { color: Colors.text, fontSize: 14, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  quick: { flexBasis: '45%', flexGrow: 1, minWidth: 0, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 14, gap: 6, justifyContent: 'space-between' },
  quickHead: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  quickName: { flex: 1, color: Colors.text, fontSize: 15, fontWeight: '600' },
  pressed: { opacity: 0.5 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  meal: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  entry: { flex: 1, gap: 2 },
  label: { color: Colors.text, fontSize: 16 },
  totals: { paddingHorizontal: Spacing.xs },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.text, borderRadius: Radius.md, padding: Spacing.md },
  toastText: { flex: 1, color: Colors.surface, fontSize: 15 },
  toastAction: { color: '#FF8A80', fontSize: 15, fontWeight: '700' },
});
