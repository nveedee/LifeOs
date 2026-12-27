import { type Food, type MealType, nutrientsFor } from '@lifeos/shared';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { FoodSearch } from '@/components/food-search';
import { Scanner } from '@/components/scanner';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { createFood, setCategory } from '@/hooks/use-food';

const MEALS: [MealType, string][] = [
  ['breakfast', 'Frühstück'],
  ['lunch', 'Mittag'],
  ['dinner', 'Abend'],
  ['snack', 'Snack'],
];

const parse = (text: string) => (text.trim() === '' ? NaN : Number(text.replace(',', '.')));

export const CATEGORY_LABELS = { food: 'Essen', drink: 'Getränk', snack: 'Snack', supplement: 'Supplement' } as const;

/** Nach Uhrzeit; ab 400 kcal ist es nie ein Snack. */
export function mealNow(kcal = 0): MealType {
  const hour = new Date().getHours();
  if (kcal >= 400 && hour >= 15 && hour < 17) return hour < 16 ? 'lunch' : 'dinner';
  if (hour < 10) return 'breakfast';
  if (hour < 15) return 'lunch';
  return hour < 17 ? 'snack' : 'dinner';
}

type Step = { name: 'scan' } | { name: 'search' } | { name: 'amount'; food: Food } | { name: 'manual'; barcode: string };

interface Props {
  onClose: () => void;
  onAdd: (foodId: number, grams: number, meal: MealType) => Promise<boolean>;
}

/** Scannen oder suchen, Menge wählen, speichern. Nur gemountet, solange offen. */
export function AddFood({ onClose, onAdd, start = 'scan' }: Props & { start?: 'scan' | 'search' }) {
  const [step, setStep] = useState<Step>({ name: start } as Step);
  return (
    <Modal animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaProvider>
        {step.name === 'scan' ? (
          <Scanner
            onClose={onClose}
            onFood={(food) => setStep({ name: 'amount', food })}
            onManual={(barcode) => setStep({ name: 'manual', barcode })}
          />
        ) : (
        <SafeAreaView style={styles.safe}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.head}>
              <Text style={styles.title}>{step.name === 'manual' ? 'Eigenes Produkt' : step.name === 'search' ? 'Suchen' : 'Lebensmittel'}</Text>
              <Pressable onPress={onClose} accessibilityRole="button" hitSlop={12}>
                <Text style={styles.link}>Schliessen</Text>
              </Pressable>
            </View>
            {step.name === 'search' ? (
              <FoodSearch
                onFood={(food) => setStep({ name: 'amount', food })}
                onManual={() => setStep({ name: 'manual', barcode: '' })}
              />
            ) : step.name === 'manual' ? (
              <Manual barcode={step.barcode} onFood={(food) => setStep({ name: 'amount', food })} />
            ) : (
              <Amount
                food={step.food}
                onBack={() => setStep({ name: start } as Step)}
                onAdd={async (grams, meal) => {
                  if (await onAdd(step.food.id, grams, meal)) onClose();
                  else return 'Nicht gespeichert';
                }}
              />
            )}
          </ScrollView>
        </SafeAreaView>
        )}
      </SafeAreaProvider>
    </Modal>
  );
}

function Manual({ barcode, onFood }: { barcode: string; onFood: (food: Food) => void }) {
  const [name, setName] = useState('');
  const [values, setValues] = useState({ kcal: '', protein: '', carbs: '', fat: '', sugar: '' });
  const [message, setMessage] = useState<string | null>(null);
  const labels = { kcal: 'Kalorien (kcal)', protein: 'Protein (g)', carbs: 'Kohlenhydrate (g)', fat: 'Fett (g)', sugar: 'Zucker (g), freiwillig' };
  const valid = name.trim() !== '' && Object.entries(values).every(([key, v]) => parse(v) >= 0 || (key === 'sugar' && v.trim() === ''));

  return (
    <>
      <Text style={styles.hint}>Werte je 100 g, wie auf der Packung.</Text>
      <Field value={name} onChangeText={setName} placeholder="Name" />
      {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
        <Field
          key={key}
          value={values[key]}
          onChangeText={(text) => setValues((v) => ({ ...v, [key]: text }))}
          keyboardType="decimal-pad"
          placeholder={labels[key]}
        />
      ))}
      {message ? <Text style={styles.message}>{message}</Text> : null}
      <Button
        label="Weiter"
        disabled={!valid}
        onPress={async () => {
          try {
            onFood(
              await createFood({
                name,
                barcode,
                kcal: parse(values.kcal),
                protein: parse(values.protein),
                carbs: parse(values.carbs),
                fat: parse(values.fat),
                sugar: values.sugar.trim() === '' ? undefined : parse(values.sugar),
              }),
            );
          } catch {
            setMessage('Nicht gespeichert. Sind die Werte je 100 g?');
          }
        }}
      />
    </>
  );
}

function Amount({
  food,
  onAdd,
  onBack,
}: {
  food: Food;
  onAdd: (grams: number, meal: MealType) => Promise<string | undefined>;
  onBack: () => void;
}) {
  const [text, setText] = useState(String(food.servingGrams));
  const [category, setKind] = useState(food.category);
  const [meal, setMeal] = useState(() => mealNow(nutrientsFor(food, food.servingGrams).kcal));
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const grams = parse(text);
  const valid = grams >= 1 && grams <= 5000;
  const total = nutrientsFor(food, valid ? grams : 0);
  const quick = [...new Set([food.servingGrams, 50, 100, 200])];

  return (
    <>
      <View>
        <Text style={styles.name}>{food.name}</Text>
        <Text style={styles.hint}>
          {food.brand ? `${food.brand} · ` : ''}
          {food.kcal} kcal und {food.protein} g Protein je 100 {category === 'drink' ? 'ml' : 'g'}
        </Text>
      </View>
      <Text style={styles.hint}>Art</Text>
      <View style={styles.inline}>
        {(Object.keys(CATEGORY_LABELS) as Food['category'][]).map((id) => (
          <Chip
            key={id}
            label={CATEGORY_LABELS[id]}
            active={category === id}
            onPress={async () => {
              const before = category;
              setKind(id);
              try {
                await setCategory(food.id, id);
                setMessage(null);
              } catch {
                setKind(before);
                setMessage('Art nicht gespeichert');
              }
            }}
          />
        ))}
      </View>
      <View style={styles.inline}>
        <Field value={text} onChangeText={setText} keyboardType="decimal-pad" accessibilityLabel="Menge in Gramm" />
        <Text style={styles.unit}>g oder ml</Text>
      </View>
      <View style={styles.inline}>
        {quick.map((q) => (
          <Chip key={q} label={`${q}`} active={grams === q} onPress={() => setText(String(q))} />
        ))}
      </View>
      <Text style={styles.hint}>Mahlzeit</Text>
      <View style={styles.inline}>
        {MEALS.map(([id, label]) => (
          <Chip key={id} label={label} active={meal === id} onPress={() => setMeal(id)} />
        ))}
      </View>
      <View style={styles.result}>
        <Text style={styles.big}>{total.kcal} kcal</Text>
        <Text style={styles.hint}>
          Protein {total.protein} g · Kohlenhydrate {total.carbs} g · Fett {total.fat} g
        </Text>
      </View>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      <Button
        label="Hinzufügen"
        disabled={!valid || saving}
        onPress={async () => {
          setSaving(true);
          const failed = await onAdd(grams, meal);
          if (failed) {
            setMessage(failed);
            setSaving(false);
          }
        }}
      />
      <Pressable onPress={onBack} accessibilityRole="button">
        <Text style={styles.link}>Anderes Produkt</Text>
      </Pressable>
    </>
  );
}

function Field(props: TextInputProps) {
  return <TextInput style={styles.input} placeholderTextColor={Colors.textMuted} {...props} />;
}

export function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      style={[styles.button, disabled && styles.off]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surface },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, gap: Spacing.md },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: Colors.text, fontSize: 24, fontWeight: '700' },
  link: { color: Colors.accent, fontSize: 16 },
  hint: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
  message: { color: Colors.text, fontSize: 15 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    minHeight: 48,
    borderRadius: Radius.sm,
    backgroundColor: Colors.background,
    paddingHorizontal: 14,
    fontSize: 17,
    color: Colors.text,
  },
  unit: { color: Colors.textMuted, fontSize: 15 },
  name: { color: Colors.text, fontSize: 20, fontWeight: '600' },
  result: { gap: 4 },
  big: { color: Colors.text, fontSize: 36, fontWeight: '700', fontVariant: ['tabular-nums'] },
  button: {
    minHeight: 52,
    paddingHorizontal: 20,
    borderRadius: 26,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: { opacity: 0.4 },
  buttonText: { color: Colors.surface, fontSize: 16, fontWeight: '600' },
  chip: { flex: 1, height: 42, borderRadius: 21, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' },
  chipActive: { backgroundColor: Colors.text },
  chipText: { color: Colors.text, fontSize: 14 },
  chipTextActive: { color: Colors.surface, fontWeight: '600' },
});
