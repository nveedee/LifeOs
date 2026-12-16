import { StyleSheet, View } from 'react-native';
import { Colors } from '@/constants/theme';

/** Balken mit runder Spitze; der letzte Wert (heute) ist kräftig, ältere sind gedämpft. */
export function Bars({ values, color, height, gap = 4, goal }: { values: (number | null)[]; color: string; height: number; gap?: number; goal?: number }) {
  const max = Math.max(1, goal ?? 0, ...values.map((v) => v ?? 0));
  return (
    <View style={{ height }}>
      {goal ? <View style={[styles.goal, { bottom: (goal / max) * height }]} /> : null}
      <View style={[styles.row, { height, gap }]}>
        {values.map((v, i) => (
          <View key={i} style={styles.slot}>
            <View
              style={[
                styles.bar,
                {
                  height: v === null ? 2 : Math.max(4, (v / max) * height),
                  backgroundColor: v === null ? Colors.line : i === values.length - 1 ? color : `${color}55`,
                },
              ]}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  slot: { flex: 1, alignItems: 'center' },
  bar: { width: '100%', maxWidth: 18, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  goal: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: Colors.barMuted },
});
