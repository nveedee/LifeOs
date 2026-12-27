import { macroGoals, type Nutrients, TARGETS } from '@lifeos/shared';
import { StyleSheet, Text, View } from 'react-native';
import { Ring } from '@/components/charts';
import { Card } from '@/components/ui';
import { number } from '@/constants/format';
import { Colors } from '@/constants/theme';

/** Kalorien gross, darunter Protein, Kohlenhydrate, Fett und Zucker. Rot heisst: über dem Limit. */
export function MacroRings({ eaten, protein, goal }: { eaten: Nutrients; protein: number; goal: number }) {
  const max = macroGoals(goal, TARGETS.proteinG);
  const left = max.kcal - eaten.kcal;
  const limit = (value: number, most: number, color: string) => (value > most ? Colors.accent : color);
  const small = [
    { label: 'Protein', value: protein, max: max.protein, color: protein >= max.protein ? Colors.good : Colors.accent },
    { label: 'Kohlenh.', value: eaten.carbs, max: max.carbs, color: limit(eaten.carbs, max.carbs, Colors.sleep) },
    { label: 'Fett', value: eaten.fat, max: max.fat, color: limit(eaten.fat, max.fat, Colors.coffee) },
    { label: 'Zucker', value: eaten.sugar ?? 0, max: max.sugar, color: limit(eaten.sugar ?? 0, max.sugar, '#8E5BB5') },
  ];

  return (
    <Card style={styles.card}>
      <Ring value={eaten.kcal / max.kcal} color={limit(eaten.kcal, max.kcal, Colors.good)} size={168} width={15}>
        <Text style={styles.big}>{number(Math.abs(left))}</Text>
        <Text style={styles.muted}>{left < 0 ? 'kcal darüber' : 'kcal übrig'}</Text>
      </Ring>
      <View style={styles.row}>
        {small.map((m) => (
          <View key={m.label} style={styles.item} accessibilityLabel={`${m.label}: ${m.value} von ${m.max} Gramm`}>
            <Ring value={m.value / m.max} color={m.color} size={64} width={7}>
              <Text style={styles.value}>{Math.round(m.value)}</Text>
            </Ring>
            <Text style={styles.label}>{m.label}</Text>
            <Text style={styles.muted}>{m.label === 'Protein' ? 'von' : 'max.'} {m.max} g</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: 20 },
  row: { flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-between' },
  item: { flex: 1, alignItems: 'center', gap: 4 },
  big: { color: Colors.text, fontSize: 36, fontWeight: '800', fontVariant: ['tabular-nums'] },
  value: { color: Colors.text, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  label: { color: Colors.text, fontSize: 13, fontWeight: '600' },
  muted: { color: Colors.textMuted, fontSize: 12 },
});
