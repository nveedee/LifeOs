import { weightAdvice, type WeightEntry, weightTrend } from '@lifeos/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Icon } from '@/components/ui';
import { number } from '@/constants/format';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { today } from '@/hooks/use-plan';

const parse = (text: string) => Number(text.replace(',', '.'));

/** Ein Wert pro Tag, vorausgefüllt mit dem letzten: meist reichen ein, zwei Tipps. */
export function WeightCard({ weights, onSave }: { weights: WeightEntry[]; onSave: (weightKg: number) => Promise<boolean> }) {
  const [text, setText] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const entered = weights.find((w) => w.day === today());
  const value = text ?? String(entered?.weightKg ?? weights.at(-1)?.weightKg ?? '');
  const { average, change } = weightTrend(weights, today());
  const step = (by: number) => setText(String(Math.round(((parse(value) || 73) + by) * 10) / 10));

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View>
          <Text style={styles.muted}>Gewicht, 7-Tage-Schnitt</Text>
          <Text style={styles.big}>
            {average === null ? '–' : `${number(average)} kg`}
            {change === null ? null : <Text style={styles.muted}> {change > 0 ? '+' : ''}{change} kg/Woche</Text>}
          </Text>
        </View>
        {entered && !editing ? (
          <Pressable onPress={() => setEditing(true)} accessibilityRole="button" hitSlop={12}>
            <Text style={styles.link}>Heute {entered.weightKg} kg</Text>
          </Pressable>
        ) : null}
      </View>
      {!entered || editing ? (
        <View style={styles.row}>
          <Pressable style={styles.step} onPress={() => step(-0.1)} accessibilityRole="button" accessibilityLabel="0,1 kg weniger">
            <Icon name="minus" size={22} color={Colors.text} />
          </Pressable>
          <TextInput style={styles.input} value={value} onChangeText={setText} keyboardType="decimal-pad" placeholder="kg" placeholderTextColor={Colors.textMuted} selectTextOnFocus accessibilityLabel="Gewicht in kg" />
          <Pressable style={styles.step} onPress={() => step(0.1)} accessibilityRole="button" accessibilityLabel="0,1 kg mehr">
            <Icon name="plus" size={22} color={Colors.text} />
          </Pressable>
          <Button
            style={styles.save}
            label="Speichern"
            disabled={!(parse(value) >= 30 && parse(value) <= 300)}
            onPress={async () => {
              if (await onSave(parse(value))) {
                setText(null);
                setEditing(false);
              }
            }}
          />
        </View>
      ) : null}
      <Text style={styles.muted}>{weightAdvice(change)}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  muted: { color: Colors.textMuted, fontSize: 13, fontWeight: '400', lineHeight: 19 },
  big: { color: Colors.text, fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  link: { color: Colors.accent, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  step: { width: 44, height: 48, borderRadius: Radius.sm, backgroundColor: Colors.fill, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, height: 48, textAlign: 'center', fontSize: 22, fontWeight: '700', color: Colors.text },
  save: { minHeight: 48 },
});
