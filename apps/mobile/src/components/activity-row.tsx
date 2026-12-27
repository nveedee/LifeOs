import type { Activity } from '@lifeos/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivitySheet } from '@/components/activity-sheet';
import { Bubble, Icon, type IconName } from '@/components/ui';
import { duration, parseDay, weekdayShort } from '@/constants/format';
import { Colors } from '@/constants/theme';

// Reihenfolge zählt: der erste passende Eintrag gewinnt.
const ICONS: [RegExp, IconName, string, string][] = [
  [/run/i, 'run', Colors.accent, 'Laufen'],
  [/ride|cycl/i, 'bike', Colors.sleep, 'Velo'],
  [/hike/i, 'hiking', Colors.good, 'Wandern'],
  [/walk/i, 'hiking', Colors.good, 'Spazieren'],
  [/tennis/i, 'tennis', Colors.coffee, 'Tennis'],
  [/hockey/i, 'hockey-sticks', Colors.accent, 'Unihockey'],
  [/swim/i, 'swim', Colors.sleep, 'Schwimmen'],
  [/weight|strength/i, 'dumbbell', Colors.text, 'Krafttraining'],
  [/ski|snowboard/i, 'ski', Colors.sleep, 'Wintersport'],
  [/workout/i, 'dumbbell', Colors.text, 'Training'],
];

/** Sportart auf Deutsch; unbekannte bleiben, wie die Uhr sie nennt. */
export const sportName = (type: string) => ICONS.find(([pattern]) => pattern.test(type))?.[3] ?? type;

export function ActivityRow({ activity: a, first }: { activity: Activity; first?: boolean }) {
  const [open, setOpen] = useState(false);
  const match = ICONS.find(([pattern]) => pattern.test(a.type));
  const details = [
    sportName(a.type),
    `${weekdayShort(a.date)} ${parseDay(a.date).getDate()}.${parseDay(a.date).getMonth() + 1}.`,
    a.durationMinutes === null ? null : duration(a.durationMinutes),
    a.calories ? `${a.calories} kcal` : null,
    a.avgHr ? `Puls ${a.avgHr}` : null,
  ].filter(Boolean);

  return (
    <Pressable style={[styles.row, !first && styles.divider]} onPress={() => setOpen(true)} accessibilityRole="button">
      <Bubble icon={match?.[1] ?? 'heart-pulse'} color={match?.[2] ?? Colors.accent} />
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {a.name}
        </Text>
        <Text style={styles.details}>{details.join(' · ')}</Text>
      </View>
      {a.distanceKm ? <Text style={styles.distance}>{a.distanceKm.toFixed(1)} km</Text> : null}
      <Icon name="chevron-right" size={20} color={Colors.textMuted} />
      {open ? <ActivitySheet id={a.id} name={a.name} onClose={() => setOpen(false)} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.line, paddingTop: 14 },
  text: { flex: 1, gap: 2 },
  name: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  details: { color: Colors.textMuted, fontSize: 13 },
  distance: { color: Colors.text, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
