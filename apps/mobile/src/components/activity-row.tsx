import type { Activity } from '@lifeos/shared';
import { StyleSheet, Text, View } from 'react-native';
import { Bubble, type IconName } from '@/components/ui';
import { duration, parseDay, weekdayShort } from '@/constants/format';
import { Colors } from '@/constants/theme';

// Reihenfolge zählt: der erste passende Eintrag gewinnt.
const ICONS: [RegExp, IconName, string][] = [
  [/run/i, 'run', Colors.accent],
  [/ride|cycl/i, 'bike', Colors.sleep],
  [/hike|walk/i, 'hiking', Colors.good],
  [/tennis/i, 'tennis', Colors.coffee],
  [/hockey/i, 'hockey-sticks', Colors.accent],
  [/swim/i, 'swim', Colors.sleep],
  [/weight|strength|workout/i, 'dumbbell', Colors.text],
  [/ski|snowboard/i, 'ski', Colors.sleep],
];

export function ActivityRow({ activity: a, first }: { activity: Activity; first?: boolean }) {
  const match = ICONS.find(([pattern]) => pattern.test(a.type));
  const details = [
    `${weekdayShort(a.date)} ${parseDay(a.date).getDate()}.${parseDay(a.date).getMonth() + 1}.`,
    a.durationMinutes === null ? null : duration(a.durationMinutes),
    a.calories ? `${a.calories} kcal` : null,
    a.avgHr ? `Puls ${a.avgHr}` : null,
  ].filter(Boolean);

  return (
    <View style={[styles.row, !first && styles.divider]}>
      <Bubble icon={match?.[1] ?? 'heart-pulse'} color={match?.[2] ?? Colors.accent} />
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.line, paddingTop: 14 },
  text: { flex: 1, gap: 2 },
  name: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  details: { color: Colors.textMuted, fontSize: 13 },
  distance: { color: Colors.text, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
