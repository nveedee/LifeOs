import { StyleSheet, Text, View } from 'react-native';
import { Bars } from '@/components/bars';
import { number } from '@/constants/format';
import { Colors, Spacing } from '@/constants/theme';

interface MetricRowProps {
  label: string;
  unit?: string;
  history: (number | null)[];
  first?: boolean;
}

/** Neuester Wert, Vergleich zum Schnitt der Tage davor und Verlauf. */
export function MetricRow({ label, unit, history, first }: MetricRowProps) {
  const latest = history.findLast((v) => v !== null) ?? null;
  const before = history.slice(0, -1).filter((v): v is number => v !== null);
  const average = before.length ? Math.round(before.reduce((a, b) => a + b, 0) / before.length) : null;

  return (
    <View style={[styles.row, !first && styles.divider]}>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>
          {latest === null ? '–' : number(latest)}
          {unit && latest !== null ? <Text style={styles.unit}> {unit}</Text> : null}
        </Text>
        <Text style={styles.average}>{average === null ? 'Noch kein Schnitt' : `Schnitt ${number(average)}`}</Text>
      </View>
      <View style={styles.chart}>
        <Bars values={history} color={Colors.text} height={40} gap={3} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: Spacing.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.line },
  text: { flex: 1, gap: 2 },
  label: { color: Colors.textMuted, fontSize: 14 },
  value: { color: Colors.text, fontSize: 26, fontWeight: '600', fontVariant: ['tabular-nums'] },
  unit: { color: Colors.textMuted, fontSize: 15, fontWeight: '400' },
  average: { color: Colors.textMuted, fontSize: 13 },
  chart: { width: 130 },
});
