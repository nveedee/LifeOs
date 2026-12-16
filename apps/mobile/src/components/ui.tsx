// Gemeinsame Bausteine, damit alle Bildschirme gleich aussehen und sich gleich bedienen.
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export const Icon = MaterialCommunityIcons;

/** Weicher Schatten für alle schwebenden Flächen. */
export const shadow = { boxShadow: '0 1px 2px rgba(23,22,26,0.04), 0 6px 20px rgba(23,22,26,0.05)' } as ViewStyle;

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, shadow, style]}>{children}</View>;
}

export function Heading({ children, aside }: { children: ReactNode; aside?: string }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.headingText} accessibilityRole="header">
        {children}
      </Text>
      {aside ? <Text style={styles.muted}>{aside}</Text> : null}
    </View>
  );
}

/** Rundes Symbol in einer zarten Tönung seiner Farbe. */
export function Bubble({ icon, color = Colors.text, size = 40 }: { icon: IconName; color?: string; size?: number }) {
  return (
    <View style={[styles.bubble, { width: size, height: size, borderRadius: size / 2, backgroundColor: `${color}17` }]}>
      <Icon name={icon} size={size * 0.52} color={color} />
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'soft' | 'light';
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
        variant === 'light' && styles.light,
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

export function ProgressBar({ value, color = Colors.accent, track }: { value: number; color?: string; track?: string }) {
  return (
    <View style={[styles.track, track ? { backgroundColor: track } : null]}>
      <View style={[styles.trackFill, { width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 18, gap: 14 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: Spacing.xs, marginTop: Spacing.sm, marginBottom: -6 },
  headingText: { color: Colors.text, fontSize: 19, fontWeight: '700', letterSpacing: -0.3 },
  muted: { color: Colors.textMuted, fontSize: 14 },
  bubble: { alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 52, paddingHorizontal: 18, borderRadius: 26, backgroundColor: Colors.accent, flexDirection: 'row', gap: Spacing.sm, alignItems: 'center', justifyContent: 'center' },
  soft: { backgroundColor: Colors.fill },
  light: { backgroundColor: Colors.surface },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  off: { opacity: 0.4 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  segmented: { flexDirection: 'row', backgroundColor: Colors.line, borderRadius: 24, padding: 4 },
  segment: { flex: 1, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: Colors.surface, ...shadow },
  segmentText: { color: Colors.textMuted, fontSize: 14, fontWeight: '600' },
  segmentTextActive: { color: Colors.text, fontWeight: '700' },
  track: { height: 8, borderRadius: 4, backgroundColor: Colors.fill, overflow: 'hidden' },
  trackFill: { height: 8, borderRadius: 4 },
});
