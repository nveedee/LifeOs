import { StyleSheet, Text, View } from 'react-native';
import { shadow } from '@/components/ui';
import { Colors, Radius } from '@/constants/theme';

export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={[styles.stat, shadow]}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stat: { flexBasis: '45%', flexGrow: 1, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 14 },
  value: { color: Colors.text, fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'] },
  label: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
});
