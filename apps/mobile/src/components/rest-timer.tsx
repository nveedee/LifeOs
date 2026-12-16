import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';

/** Pause nach einem Satz. Rechnet mit der Endzeit, damit sie auch nach dem Sperrbildschirm stimmt. */
export function RestTimer({ until, onChange }: { until: number; onChange: (until: number | null) => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [until]);
  const left = Math.max(0, Math.ceil((until - now) / 1000));

  return (
    <View style={[styles.bar, left === 0 && styles.ready]}>
      <Text style={styles.time}>
        {left ? `Pause ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Weiter geht’s'}
      </Text>
      {left ? (
        <Pressable style={styles.button} onPress={() => onChange(until + 30_000)} accessibilityRole="button">
          <Text style={styles.buttonText}>+30 s</Text>
        </Pressable>
      ) : null}
      <Pressable style={styles.button} onPress={() => onChange(null)} accessibilityRole="button">
        <Text style={styles.buttonText}>{left ? 'Überspringen' : 'OK'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.text,
    borderRadius: Radius.md,
    padding: 12,
  },
  ready: { backgroundColor: Colors.good },
  time: { flex: 1, color: Colors.surface, fontSize: 22, fontWeight: '700', paddingLeft: Spacing.xs, fontVariant: ['tabular-nums'] },
  button: { minHeight: 44, paddingHorizontal: 14, borderRadius: Radius.sm, backgroundColor: 'rgba(255,255,255,0.18)', justifyContent: 'center' },
  buttonText: { color: Colors.surface, fontSize: 15, fontWeight: '600' },
});
