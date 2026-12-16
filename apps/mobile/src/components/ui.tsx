// Gemeinsame Bausteine, damit alle Bildschirme gleich aussehen und sich gleich bedienen.
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export const Icon = MaterialCommunityIcons;

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Heading({ children, aside }: { children: ReactNode; aside?: string }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.headingText}>{children}</Text>
      {aside ? <Text style={styles.muted}>{aside}</Text> : null}
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'soft';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, icon, variant = 'primary', disabled, style }: ButtonProps) {
  const color = variant === 'primary' ? Colors.surface : Colors.text;
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        variant === 'soft' && styles.soft,
        pressed && styles.pressed,
        disabled && styles.off,
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      {icon ? <Icon name={icon} size={20} color={color} /> : null}
      <Text style={[styles.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: [T, string][];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map(([id, label]) => (
        <Pressable
          key={id}
          style={[styles.segment, id === value && styles.segmentActive]}
          onPress={() => onChange(id)}
          accessibilityRole="tab"
          accessibilityState={{ selected: id === value }}
        >
          <Text style={[styles.segmentText, id === value && styles.segmentTextActive]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ProgressBar({ value, color = Colors.accent }: { value: number; color?: string }) {
  return (
    <View style={styles.track}>
      <View style={[styles.trackFill, { width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, gap: 12 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: Spacing.xs, marginBottom: -10 },
  headingText: { color: Colors.text, fontSize: 19, fontWeight: '700' },
  muted: { color: Colors.textMuted, fontSize: 14 },
  button: {
    minHeight: 52,
    paddingHorizontal: 18,
    borderRadius: Radius.sm,
    backgroundColor: Colors.accent,
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soft: { backgroundColor: Colors.fill },
  pressed: { opacity: 0.7 },
  off: { opacity: 0.4 },
  buttonText: { fontSize: 16, fontWeight: '600' },
  segmented: { flexDirection: 'row', backgroundColor: Colors.line, borderRadius: Radius.sm, padding: 3 },
  segment: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: Colors.surface },
  segmentText: { color: Colors.textMuted, fontSize: 15 },
  segmentTextActive: { color: Colors.text, fontWeight: '600' },
  track: { height: 10, borderRadius: 5, backgroundColor: Colors.fill, overflow: 'hidden' },
  trackFill: { height: 10, borderRadius: 5 },
});
