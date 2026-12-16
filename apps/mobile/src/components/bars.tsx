import { StyleSheet, View } from 'react-native';
import { Colors } from '@/constants/theme';

/** Kleines Balkendiagramm; der letzte Wert (heute) ist hervorgehoben. */
export function Bars({ values, color, height, gap = 4 }: { values: (number | null)[]; color: string; height: number; gap?: number }) {
  const max = Math.max(1, ...values.map((v) => v ?? 0));
  return (
    <View style={[styles.row, { height, gap }]}>
      {values.map((v, i) => (
        <View
          key={i}
          style={[
            styles.bar,
            { height: v === null ? 2 : Math.max(3, (v / max) * height) },
            { backgroundColor: i === values.length - 1 && v !== null ? color : Colors.barMuted },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  bar: { flex: 1, borderRadius: 3 },
});
