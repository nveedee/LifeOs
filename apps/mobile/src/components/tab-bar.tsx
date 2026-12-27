// Schwebende Leiste im Glas-Look. Echtes „Liquid Glass“ gibt es nur in nativen Apps;
// im Browser kommt ein Weichzeichner dem am nächsten.
import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/ui';
import { Colors } from '@/constants/theme';
import type { PageName } from '@/lib/pages';

export const TABS: [PageName, string, IconName, IconName][] = [
  ['today', 'Heute', 'home', 'home-outline'],
  ['sport', 'Sport', 'run', 'run'],
  ['nutrition', 'Essen', 'food-apple', 'food-apple-outline'],
  ['progress', 'Verlauf', 'chart-box', 'chart-box-outline'],
];

const HEIGHT = 66;
const PADDING = 5;
const useBottom = () => Math.max(useSafeAreaInsets().bottom, 16);

/** So viel Platz muss unten frei bleiben, damit die Leiste nichts verdeckt. */
export const useTabSpace = () => HEIGHT + useBottom() + 12;

const glass = {
  backdropFilter: 'blur(24px) saturate(180%)',
  WebkitBackdropFilter: 'blur(24px) saturate(180%)',
  boxShadow: '0 8px 32px rgba(20, 21, 24, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.8)',
} as ViewStyle;

interface Props {
  position: Animated.Value;
  index: number;
  onSelect: (index: number) => void;
}

export function TabBar({ position, index, onSelect }: Props) {
  const bottom = useBottom();
  const [width, setWidth] = useState(0);
  const item = Math.max(0, (width - 2 * PADDING) / TABS.length);
  const last = TABS.length - 1;
  return (
    <View style={[styles.wrap, { bottom }]}>
      <View style={[styles.bar, glass]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {/* Die Markierung wandert mit dem Finger mit. */}
        <Animated.View
          style={[styles.pill, { width: item, transform: [{ translateX: position.interpolate({ inputRange: [0, last], outputRange: [0, last * item], extrapolate: 'clamp' }) }] }]}
        />
        {TABS.map(([name, title, active, inactive], i) => {
          const focused = index === i;
          const color = focused ? Colors.accent : Colors.textMuted;
          return (
            <Pressable key={name} style={styles.item} onPress={() => onSelect(i)} accessibilityRole="tab" accessibilityState={{ selected: focused }}>
              <Icon name={focused ? active : inactive} size={25} color={color} />
              <Text style={[styles.label, { color }]}>{title}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16, pointerEvents: 'box-none' },
  bar: {
    width: '100%',
    maxWidth: 440,
    height: HEIGHT,
    flexDirection: 'row',
    padding: PADDING,
    borderRadius: HEIGHT / 2,
    backgroundColor: 'rgba(255, 255, 255, 0.62)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(20, 21, 24, 0.10)',
  },
  item: { flex: 1, borderRadius: HEIGHT / 2, alignItems: 'center', justifyContent: 'center', gap: 1 },
  pill: { position: 'absolute', top: PADDING, bottom: PADDING, left: PADDING, borderRadius: HEIGHT / 2, backgroundColor: 'rgba(20, 21, 24, 0.07)' },
  label: { fontSize: 11, fontWeight: '700' },
});
