import { BEDTIME_LIMIT_MG, bedtime, compareNights, lastCoffee, mgAtBedtime, sleepGrade } from '@lifeos/shared';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ring } from '@/components/charts';
import { Card, Icon, ProgressBar } from '@/components/ui';
import { duration, parseDay, weekdayShort } from '@/constants/format';
import { Colors, Radius } from '@/constants/theme';
import { timeNow, type useCaffeine } from '@/hooks/use-caffeine';
import { useHistory } from '@/hooks/use-intervals';
import { today } from '@/hooks/use-plan';

const color = (grade: number) => (grade >= 80 ? Colors.good : grade >= 60 ? Colors.coffee : Colors.accent);
const word = (grade: number) => (grade >= 80 ? 'Gut geschlafen' : grade >= 60 ? 'Okay geschlafen' : 'Schlecht geschlafen');

const dayBefore = (day: string) => {
  const d = parseDay(day);
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

interface Props {
  caffeine: ReturnType<typeof useCaffeine>;
  version?: number;
  /** Mit `children` (Eintragen auf „Heute“) bleibt der Vergleich weg. */
  children?: ReactNode;
}

/** Letzte Nacht mit Note, Koffein beim Schlafengehen, spätester Kaffee und der eigene Vergleich. */
export function SleepCard({ caffeine, version = 0, children }: Props) {
  const { state } = caffeine;
  const nights = (useHistory(31, version).data ?? []).map((n) => ({ ...n, sleepScore: n.sleepScore ?? null }));
  if (!state) return null;
  const day = today();
  const { wakeTime, coffeeMg, since } = state.settings;
  const last = [...nights].reverse().find((n) => sleepGrade(n) !== null);
  const grade = last ? sleepGrade(last)! : null;
  const before = last ? mgAtBedtime(state.entries, wakeTime, dayBefore(last.day)) : 0;
  const latest = lastCoffee(state.entries, wakeTime, day, timeNow(), coffeeMg);
  const { low, high } = compareNights(state.entries, nights, wakeTime, since ?? day, day);
  const enough = low.nights >= 3 && high.nights >= 3;

  return (
    <Card>
      <Text style={styles.title}>Schlaf & Koffein</Text>
      {last && grade !== null ? (
        <View style={styles.row}>
          <Ring value={grade / 100} color={color(grade)} size={84} width={9}>
            <Text style={styles.grade}>{grade}</Text>
          </Ring>
          <View style={styles.flex}>
            <Text style={styles.label}>{word(grade)}</Text>
            <Text style={styles.muted}>
              {last.day === day ? 'Letzte Nacht' : `${weekdayShort(last.day)} ${parseDay(last.day).getDate()}.${parseDay(last.day).getMonth() + 1}.`}
              {last.sleepMinutes === null ? '' : ` · ${duration(last.sleepMinutes)}`}
            </Text>
            {since && dayBefore(last.day) >= since ? <Text style={styles.muted}>≈ {before} mg Koffein beim Einschlafen</Text> : null}
          </View>
        </View>
      ) : (
        <Text style={styles.muted}>Noch keine Nacht von der Uhr. Trag sie auch zum Schlafen.</Text>
      )}

      <View style={styles.tip}>
        <Icon name="coffee" size={20} color={latest ? Colors.coffee : Colors.accent} />
        <Text style={styles.tipText}>
          {latest ? `Letzter Kaffee heute: bis ${latest} Uhr` : 'Heute besser kein Koffein mehr'}
          <Text style={styles.muted}> · Bett um {bedtime(wakeTime, day).time}</Text>
        </Text>
      </View>

      {children ?? (enough ? (
        <>
          {(
            [
              [`Unter ${BEDTIME_LIMIT_MG} mg beim Einschlafen`, low],
              ['Darüber', high],
            ] as const
          ).map(([label, group]) => (
            <View key={label} style={styles.compare}>
              <View style={styles.between}>
                <Text style={styles.muted}>{label}</Text>
                <Text style={styles.label}>Note {group.grade}</Text>
              </View>
              <ProgressBar value={group.grade! / 100} />
            </View>
          ))}
          <Text style={styles.muted}>
            {low.grade! - high.grade! >= 3
              ? `Mit wenig Koffein schläfst du ${low.grade! - high.grade!} Punkte besser.`
              : 'Bisher kein klarer Unterschied bei dir.'}
          </Text>
        </>
      ) : (
        <Text style={styles.muted}>
          Dein Vergleich kommt nach je 3 Nächten: wenig Koffein {Math.min(3, low.nights)}/3, viel {Math.min(3, high.nights)}/3.
        </Text>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  flex: { flex: 1, gap: 2 },
  grade: { color: Colors.text, fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
  label: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  muted: { color: Colors.textMuted, fontSize: 13, lineHeight: 19, fontWeight: '400' },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: Radius.sm, backgroundColor: Colors.fill },
  tipText: { flex: 1, color: Colors.text, fontSize: 14, fontWeight: '700' },
  compare: { gap: 6 },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
});
