import { StyleSheet, Text, View } from 'react-native';
import { Sparkline } from '@/components/charts';
import { number } from '@/constants/format';
import { Colors, Spacing } from '@/constants/theme';

interface MetricRowProps {
  label: string;
  unit?: string;
  history: (number | null)[];
  first?: boolean;
  color?: string;
  format?: (value: number) => string;
}

/** Neuester Wert, Vergleich zum Schnitt der Tage davor und Verlauf. */
export function MetricRow({ label, unit, history, first, color, format = number }: MetricRowProps) {
  const latest = history.filter((v) => v !== null).at(-1) ?? null;
  const before = history.slice(0, -1).filter((v): v is number => v !== null);
  const average = before.length ? Math.round(before.reduce((a, b) => a + b, 0) / before.length) : null;

  return (
    <View style={[styles.row, !first && styles.divider]}>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>
          {latest === null ? '–' : format(latest)}
          {unit && latest !== null ? <Text style={styles.unit}> {unit}</Text> : null}
        </Text>
        <Text style={styles.average}>{average === null ? 'Noch kein Schnitt' : `Schnitt ${format(average)}`}</Text>
      </View>
      <View style={styles.chart}>
        <Sparkline values={history} color={color} height={44} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.line, paddingTop: 14 },
  text: { flex: 1, gap: 2 },
  label: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },
  value: { color: Colors.text, fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
  unit: { color: Colors.textMuted, fontSize: 14, fontWeight: '500' },
  average: { color: Colors.textMuted, fontSize: 12 },
  chart: { width: 140 },
});
