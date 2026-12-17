import { type CanteenDish, type Food, nutrientsFor } from '@lifeos/shared';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Icon } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { type CanteenPlace, loadCanteen, saveDish } from '@/hooks/use-food';

/** Heutige Menüs einer Kantine; ein Tipp trägt die Portion ein. */
export function CanteenMenu({ place, onPick }: { place: CanteenPlace; onPick: (food: Food) => Promise<void> }) {
  const [dishes, setDishes] = useState<CanteenDish[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDishes(null);
    setError(null);
    loadCanteen(place).then(setDishes, () => setError('Menü gerade nicht abrufbar. Trag die Werte über „Suchen“ ein.'));
  }, [place]);

  const pick = async (dish: CanteenDish) => {
    setBusy(true);
    try {
      await onPick(await saveDish(place, dish.station));
    } catch {
      setError('Nicht gespeichert');
    }
    setBusy(false);
  };

  return (
    <Card>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!dishes && !error ? <Text style={styles.muted}>Menü wird geladen …</Text> : null}
      {dishes && !dishes.length ? <Text style={styles.muted}>Heute steht kein Menü online.</Text> : null}
      {dishes?.map((dish) => {
        const portion = nutrientsFor(dish, dish.grams);
        return (
          <Pressable
            key={dish.station}
            style={({ pressed }) => [styles.row, (pressed || busy) && styles.pressed]}
            disabled={busy}
            onPress={() => pick(dish)}
            accessibilityRole="button"
            accessibilityLabel={`${dish.name} eintragen`}
          >
            <View style={styles.flex}>
              <Text style={styles.name}>{dish.name}</Text>
              <Text style={styles.muted} numberOfLines={2}>
                {dish.description}
              </Text>
              <Text style={styles.values}>
                {Math.round(portion.kcal)} kcal · {Math.round(portion.protein)} g Protein · {dish.grams} g
              </Text>
            </View>
            <Icon name="plus-circle" size={28} color={Colors.accent} />
          </Pressable>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.5 },
  flex: { flex: 1, gap: 2 },
  name: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  muted: { color: Colors.textMuted, fontSize: 13 },
  values: { color: Colors.text, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  error: { color: Colors.accent, fontSize: 14 },
});
