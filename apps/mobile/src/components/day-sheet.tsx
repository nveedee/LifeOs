import { type Activity, type DayDetail, type FoodEntry, goalKcal, sumNutrients, TARGETS, WORKOUTS } from '@lifeos/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityRow } from '@/components/activity-row';
import { Line, Sheet } from '@/components/sheet';
import { Card, Icon } from '@/components/ui';
import { duration, longDate, number, parseDay } from '@/constants/format';
import { Colors } from '@/constants/theme';
import { useLearned } from '@/hooks/use-energy';
import { useActivities, useApi } from '@/hooks/use-intervals';
import { today } from '@/hooks/use-plan';

const NAMES = new Map(Object.values(WORKOUTS).flatMap((w) => w.exercises.map((e) => [e.id, e.name] as const)));

function shift(day: string, by: number) {
  const d = parseDay(day);
  d.setDate(d.getDate() + by);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Ein ganzer Tag zum Nachschauen; mit den Pfeilen vor und zurück. */
export function DaySheet({ start, onClose }: { start: string; onClose: () => void }) {
  const [day, setDay] = useState(start);
  const last = day >= today();
  return (
    <Sheet title={longDate(parseDay(day))} onClose={onClose}>
      <View style={styles.nav}>
        <Arrow icon="chevron-left" label="Tag zurück" onPress={() => setDay(shift(day, -1))} />
        <Text style={styles.muted}>{day === today() ? 'Heute' : day === shift(today(), -1) ? 'Gestern' : `${parseDay(day).getFullYear()}`}</Text>
        <Arrow icon="chevron-right" label="Tag vor" disabled={last} onPress={() => setDay(shift(day, 1))} />
      </View>
      {/* key: beim Blättern nie kurz die Werte des vorherigen Tages zeigen */}
      <Day key={day} day={day} />
    </Sheet>
  );
}

function Day({ day }: { day: string }) {
  const detail = useApi<DayDetail>(`/api/plan/day?day=${day}`);
  const food = useApi<FoodEntry[]>(`/api/nutrition/entries?day=${day}`);
  const all = useActivities();
  const learnedBase = useLearned()?.base;
  const d = detail.data;
  if (!d || !food.data) return <Text style={styles.muted}>{detail.error ?? food.error ?? 'Lädt …'}</Text>;

  const activities: Activity[] = (all.data ?? []).filter((a) => a.date === day);
  const sport = activities.reduce((sum, a) => sum + (a.calories ?? 0), 0);
  const total = sumNutrients(food.data);
  const exercises = [...new Set(d.sets.map((s) => s.exercise))];
  const show = (value: number | null, format: (v: number) => string) => (value === null ? '–' : format(value));

  return (
    <>
      <Card>
        <Text style={styles.title}>Essen</Text>
        {food.data.length || d.proteinExtraG ? (
          <>
            <Line label="Kalorien" value={`${number(Math.round(total.kcal))} von ${number(goalKcal(d.weightKg, sport, learnedBase))} kcal`} />
            <Line label="Protein" value={`${Math.round(total.protein + d.proteinExtraG)} von ${TARGETS.proteinG} g`} />
            <Line label="Kohlenhydrate · Fett" value={`${Math.round(total.carbs)} g · ${Math.round(total.fat)} g`} />
            <View style={styles.list}>
              {food.data.map((e) => (
                <Line key={e.id} label={`${e.name}, ${Math.round(e.grams)} g`} value={`${Math.round(e.kcal)} kcal`} />
              ))}
            </View>
          </>
        ) : (
          <Text style={styles.muted}>Nichts eingetragen.</Text>
        )}
      </Card>

      <Card>
        <Text style={styles.title}>Training</Text>
        {exercises.map((id) => (
          <Line
            key={id}
            label={NAMES.get(id) ?? id}
            value={d.sets
              .filter((s) => s.exercise === id)
              .map((s) => (s.weightKg === null ? `${s.reps}` : `${s.weightKg} kg × ${s.reps}`))
              .join('\n')}
          />
        ))}
        {activities.map((a) => (
          <ActivityRow key={a.id} activity={a} />
        ))}
        {!exercises.length && !activities.length ? <Text style={styles.muted}>Kein Training erfasst.</Text> : null}
      </Card>

      <Card>
        <Text style={styles.title}>Körper</Text>
        <Line label="Gewicht" value={show(d.weightKg, (v) => `${v} kg`)} />
        <Line label="Schlaf" value={show(d.sleepMinutes, duration)} />
        <Line label="Schritte" value={show(d.steps, number)} />
        <Line label="Ruhepuls" value={show(d.restingHr, String)} />
        <Line label="HRV" value={show(d.hrvMs, (v) => `${v} ms`)} />
        <Line label="Kreatin" value={d.creatine ? 'Genommen' : '–'} />
      </Card>
    </>
  );
}

function Arrow({ icon, label, onPress, disabled }: { icon: 'chevron-left' | 'chevron-right'; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable style={[styles.arrow, disabled && styles.off]} onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={28} color={Colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 52, height: 44, borderRadius: 22, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  muted: { color: Colors.textMuted, fontSize: 14 },
  title: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  list: { gap: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.line, paddingTop: 12 },
});
