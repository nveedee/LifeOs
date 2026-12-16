import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { Activity } from '@lifeos/shared';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { duration, parseDay, weekdayShort } from '@/constants/format';
import { Colors, Radius } from '@/constants/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

// Reihenfolge zählt: der erste passende Eintrag gewinnt.
const ICONS: [RegExp, IconName][] = [
  [/run/i, 'run'],
  [/ride|cycl/i, 'bike'],
  [/hike|walk/i, 'hiking'],
  [/tennis/i, 'tennis'],
  [/hockey/i, 'hockey-sticks'],
  [/swim/i, 'swim'],
  [/weight|strength|workout/i, 'dumbbell'],
  [/ski|snowboard/i, 'ski'],
];

export function ActivityRow({ activity: a, first }: { activity: Activity; first?: boolean }) {
  const icon = ICONS.find(([pattern]) => pattern.test(a.type))?.[1] ?? 'heart-pulse';
  const details = [
    `${weekdayShort(a.date)} ${parseDay(a.date).getDate()}.${parseDay(a.date).getMonth() + 1}.`,
    a.durationMinutes === null ? null : duration(a.durationMinutes),
  ].filter(Boolean);

  return (
    <View style={[styles.row, !first && styles.divider]}>
      <View style={styles.icon}>
        <MaterialCommunityIcons name={icon} size={22} color={Colors.text} />
      </View>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {a.name}
        </Text>
        <Text style={styles.details}>{details.join(' · ')}</Text>
      </View>
      {a.distanceKm ? <Text style={styles.distance}>{a.distanceKm.toFixed(1)} km</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.line },
  icon: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
  name: { color: Colors.text, fontSize: 16, fontWeight: '500' },
  details: { color: Colors.textMuted, fontSize: 13 },
  distance: { color: Colors.text, fontSize: 16, fontVariant: ['tabular-nums'] },
});
