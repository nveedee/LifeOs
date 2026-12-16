// Schwebende Leiste im Glas-Look. Echtes „Liquid Glass“ gibt es nur in nativen Apps;
// im Browser kommt ein Weichzeichner dem am nächsten.
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/ui';
import { Colors } from '@/constants/theme';

export const TABS: [string, string, IconName, IconName][] = [
  ['index', 'Heute', 'home', 'home-outline'],
  ['plan', 'Training', 'dumbbell', 'dumbbell'],
  ['nutrition', 'Essen', 'food-apple', 'food-apple-outline'],
  ['progress', 'Verlauf', 'chart-box', 'chart-box-outline'],
];

const HEIGHT = 66;
const useBottom = () => Math.max(useSafeAreaInsets().bottom, 16);

/** So viel Platz muss unten frei bleiben, damit die Leiste nichts verdeckt. */
export const useTabSpace = () => HEIGHT + useBottom() + 12;

const glass = {
  backdropFilter: 'blur(24px) saturate(180%)',
  WebkitBackdropFilter: 'blur(24px) saturate(180%)',
  boxShadow: '0 8px 32px rgba(20, 21, 24, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.8)',
} as ViewStyle;

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export function TabBar({ state, navigateToTab }: Props) {
  const bottom = useBottom();
  return (
    <View style={[styles.wrap, { bottom }]}>
      <View style={[styles.bar, glass]}>
        {state.routes.map((route, i) => {
          const tab = TABS.find(([name]) => name === route.name);
          if (!tab) return null;
          const [, title, active, inactive] = tab;
          const focused = state.index === i;
          const color = focused ? Colors.accent : Colors.textMuted;
          return (
            <Pressable
              key={route.key}
              style={[styles.item, focused && styles.itemActive]}
              onPress={() => navigateToTab(route.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
            >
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
    padding: 5,
    borderRadius: HEIGHT / 2,
    backgroundColor: 'rgba(255, 255, 255, 0.62)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(20, 21, 24, 0.10)',
  },
  item: { flex: 1, borderRadius: HEIGHT / 2, alignItems: 'center', justifyContent: 'center', gap: 1 },
  itemActive: { backgroundColor: 'rgba(20, 21, 24, 0.07)' },
  label: { fontSize: 11, fontWeight: '700' },
});
