import { BASIC_FOODS, type Food } from '@lifeos/shared';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Icon } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { addBasic, loadFoods } from '@/hooks/use-food';

/** Eigene Produkte und Grundnahrungsmittel nach Namen durchsuchen. */
export function FoodSearch({ onFood, onManual }: { onFood: (food: Food) => void; onManual: () => void }) {
  const [query, setQuery] = useState('');
  const [own, setOwn] = useState<Food[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    loadFoods().then(setOwn, () => setMessage('Gespeicherte Produkte nicht erreichbar'));
  }, []);

  const needle = query.trim().toLowerCase();
  const matches = (name: string, brand?: string | null) => `${name} ${brand ?? ''}`.toLowerCase().includes(needle);
  const saved = own.filter((f) => matches(f.name, f.brand));
  // Schon übernommene Grundnahrungsmittel nicht doppelt zeigen.
  const basics = BASIC_FOODS.filter((b) => matches(b.name) && !own.some((f) => !f.barcode && f.name === b.name));

  return (
    <View style={styles.list}>
      <TextInput
        style={styles.input}
        value={query}
        onChangeText={setQuery}
        placeholder="z. B. Poulet, Reis, Quark"
        placeholderTextColor={Colors.textMuted}
        autoCorrect={false}
        accessibilityLabel="Lebensmittel suchen"
      />
      {message ? <Text style={styles.muted}>{message}</Text> : null}
      {saved.slice(0, 30).map((f) => (
        <Row key={f.id} name={f.name} detail={`${f.brand ? `${f.brand} · ` : ''}${f.kcal} kcal · ${f.protein} g Protein`} onPress={() => onFood(f)} />
      ))}
      {basics.map((b) => (
        <Row
          key={b.key}
          name={b.name}
          detail={`${b.kcal} kcal · ${b.protein} g Protein je 100`}
          onPress={() => addBasic(b.key).then(onFood, () => setMessage('Nicht gespeichert'))}
        />
      ))}
      {!saved.length && !basics.length ? <Text style={styles.muted}>Nichts gefunden.</Text> : null}
      <Button label="Werte selbst eingeben" variant="soft" onPress={onManual} />
    </View>
  );
}

function Row({ name, detail, onPress }: { name: string; detail: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button">
      <View style={styles.text}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.muted}>{detail}</Text>
      </View>
      <Icon name="chevron-right" size={22} color={Colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.sm },
  input: { height: 52, borderRadius: Radius.sm, backgroundColor: Colors.fill, paddingHorizontal: 14, fontSize: 17, color: Colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.line,
  },
  pressed: { opacity: 0.5 },
  text: { flex: 1, gap: 2 },
  name: { color: Colors.text, fontSize: 16, fontWeight: '500' },
  muted: { color: Colors.textMuted, fontSize: 13 },
});
