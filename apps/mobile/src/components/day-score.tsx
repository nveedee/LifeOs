import { type Activity, type DayMetrics, goalKcal, type Progress, rateDay } from '@lifeos/shared';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ring } from '@/components/charts';
import { Card } from '@/components/ui';
import { parseDay, weekdayShort } from '@/constants/format';
import { Colors } from '@/constants/theme';
import { useLearned } from '@/hooks/use-energy';

interface Props {
  days: Progress['days'];
  lifts: Progress['lifts'];
  metrics: DayMetrics[];
  activities: Activity[];
  weightKg: number | null;
  onDay: (day: string) => void;
}

const color = (score: number) => (score >= 75 ? Colors.good : score >= 50 ? Colors.coffee : Colors.accent);

/** Heutiges Rating gross, darunter die letzten 7 Tage. Der letzte Eintrag in `days` ist heute. */
export function DayScore({ days, lifts, metrics, activities, weightKg, onDay }: Props) {
  const learnedBase = useLearned()?.base;
  const trainedDays = new Set([...lifts.map((l) => l.day), ...activities.map((a) => a.date)]);
  const week = days.slice(-7).map((d) => {
    const measured = metrics.find((m) => m.day === d.day);
    const sport = activities.filter((a) => a.date === d.day).reduce((sum, a) => sum + (a.calories ?? 0), 0);
    const from = parseDay(d.day);
    from.setDate(from.getDate() - 6);
    const trainingsLast7 = [...trainedDays].filter((t) => parseDay(t) >= from && t <= d.day).length;
    const rating = rateDay({
      sleepMinutes: measured?.sleepMinutes ?? null,
      steps: measured?.steps ?? null,
      proteinG: d.proteinG,
      kcal: d.kcal,
      goalKcal: goalKcal(weightKg, sport, learnedBase),
      trained: trainedDays.has(d.day),
      trainingsLast7,
      creatine: d.creatine,
    });
    // Ohne jeden Eintrag gibt es für frühere Tage keine Note.
    const empty = !d.proteinG && !d.kcal && !d.creatine && !trainedDays.has(d.day);
    return { day: d.day, empty, ...rating };
  });
  const now = week.at(-1);
  if (!now) return null;

  return (
    <Card style={styles.card}>
      <View style={styles.today}>
        <Ring value={now.score / 100} color={color(now.score)} size={104} width={11}>
          <Text style={styles.score}>{now.score}</Text>
        </Ring>
        <View style={styles.flex}>
          <Text style={styles.title}>Tagesrating</Text>
          <Text style={styles.muted}>{now.tip}</Text>
        </View>
      </View>
      <View style={styles.week}>
        {week.map((d) => (
          <Pressable key={d.day} style={styles.day} onPress={() => onDay(d.day)} accessibilityRole="button" hitSlop={8}>
            <Text style={[styles.number, { color: d.empty ? Colors.textMuted : color(d.score) }]}>{d.empty ? '–' : d.score}</Text>
            <Text style={styles.muted}>{weekdayShort(d.day)}</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16 },
  today: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  flex: { flex: 1, gap: 4 },
  score: { color: Colors.text, fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
  title: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  muted: { color: Colors.textMuted, fontSize: 13, lineHeight: 19 },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 2 },
  number: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
