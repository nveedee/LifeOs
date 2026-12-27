import type { Activity } from '@lifeos/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityRow } from '@/components/activity-row';
import { Screen } from '@/components/screen';
import { Stat } from '@/components/stat';
import { Card, Heading } from '@/components/ui';
import { WeekStreak } from '@/components/week-streak';
import { duration, parseDay } from '@/constants/format';
import { Colors, Spacing } from '@/constants/theme';
import { useActivities, useGarminSync } from '@/hooks/use-intervals';

export default function SportScreen() {
  const synced = useGarminSync();
  const { data, error } = useActivities(synced);
  const [all, setAll] = useState(false);
  const activities: Activity[] = data ?? [];
  const shown = all ? activities : activities.slice(0, 10);
  const from = new Date();
  from.setDate(from.getDate() - 6);
  from.setHours(0, 0, 0, 0);
  const week = activities.filter((a) => parseDay(a.date) >= from);
  const total = (pick: (a: Activity) => number | null) => week.reduce((sum, a) => sum + (pick(a) ?? 0), 0);

  return (
    <Screen title="Sport" subtitle="Alles von deiner Garmin">
      {data ? <WeekStreak sportDays={activities.map((a) => a.date)} /> : null}
      <Text style={styles.muted}>Fest im Plan: Unihockey am Mittwoch und Freitag, 18:45–20:15</Text>

      <Heading>Letzte 7 Tage</Heading>
      <View style={styles.stats}>
        <Stat value={String(week.length)} label="Trainings" />
        <Stat value={duration(total((a) => a.durationMinutes))} label="Trainingszeit" />
        <Stat value={String(total((a) => a.calories))} label="kcal verbrannt" />
      </View>

      <Heading>Deine Trainings</Heading>
      <Card>
        {shown.length ? (
          shown.map((a, i) => <ActivityRow key={a.id} activity={a} first={i === 0} />)
        ) : (
          <Text style={styles.muted}>{error ?? (data ? 'Noch keine Trainings von der Uhr.' : 'Lädt …')}</Text>
        )}
      </Card>
      {!all && activities.length > shown.length ? (
        <Pressable onPress={() => setAll(true)} accessibilityRole="button">
          <Text style={styles.more}>Alle {activities.length} anzeigen</Text>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  more: { color: Colors.accent, fontSize: 16, textAlign: 'center', padding: Spacing.sm },
});
