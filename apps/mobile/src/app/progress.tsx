import { TARGETS, WORKOUTS, type Activity, type Progress } from '@lifeos/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActivityRow } from '@/components/activity-row';
import { Bars } from '@/components/bars';
import { Sparkline } from '@/components/charts';
import { CaffeineView } from '@/components/caffeine';
import { DaySheet } from '@/components/day-sheet';
import { MetricRow } from '@/components/metric-row';
import { Screen } from '@/components/screen';
import { Button, Card, Heading, Segmented, shadow } from '@/components/ui';
import { WeekCheck } from '@/components/week-check';
import { duration, parseDay } from '@/constants/format';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useActivities, useHistory, useIntervals } from '@/hooks/use-intervals';
import { today, usePlan } from '@/hooks/use-plan';
import { useProgress } from '@/hooks/use-progress';

const EXERCISE_NAMES = new Map(Object.values(WORKOUTS).flatMap((w) => w.exercises.map((e) => [e.id, e.name] as const)));
const shortDate = (day: string) => `${parseDay(day).getDate()}.${parseDay(day).getMonth() + 1}.`;

export default function ProgressScreen() {
  const [view, setView] = useState<'progress' | 'caffeine' | 'body' | 'activities'>('progress');
  return (
    <Screen title="Verlauf">
      <Segmented
        options={[
          ['progress', 'Fortschritt'],
          ['caffeine', 'Koffein'],
          ['body', 'Körper'],
          ['activities', 'Sport'],
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'progress' ? <Overview /> : view === 'caffeine' ? <CaffeineView /> : view === 'body' ? <Body /> : <Activities />}
    </Screen>
  );
}

function Loading({ error }: { error: string | null }) {
  return (
    <Card>
      <Text style={styles.muted}>{error ?? 'Lädt …'}</Text>
    </Card>
  );
}

function Overview() {
  const { data, error } = useProgress();
  const [openDay, setOpenDay] = useState(false);
  if (!data) return <Loading error={error} />;
  const week = data.days.slice(-7);
  const reached = week.filter((d) => d.proteinG >= TARGETS.proteinG).length;
  const creatine = week.filter((d) => d.creatine).length;

  return (
    <>
      <Button label="Frühere Tage ansehen" icon="calendar-search" variant="light" style={shadow} onPress={() => setOpenDay(true)} />
      {openDay ? <DaySheet start={today()} onClose={() => setOpenDay(false)} /> : null}
      <WeekCheck />
      <View style={styles.stats}>
        <Stat value={`${reached}/7`} label="Tage Protein-Ziel" />
        <Stat value={`${creatine}/7`} label="Tage Kreatin" />
      </View>
      <Card>
        <View style={styles.between}>
          <Text style={styles.title}>Protein, 14 Tage</Text>
          <Text style={styles.muted}>Ziel {TARGETS.proteinG} g</Text>
        </View>
        <Bars values={data.days.map((d) => d.proteinG || null)} color={Colors.accent} height={96} gap={5} goal={TARGETS.proteinG} />
      </Card>
      <Heading>Kraft</Heading>
      <Lifts lifts={data.lifts} />
    </>
  );
}

/** Je Übung: aktueller bester Satz und Veränderung seit dem ersten Eintrag. */
function Lifts({ lifts }: { lifts: Progress['lifts'] }) {
  const byExercise = new Map<string, Progress['lifts']>();
  for (const l of lifts) byExercise.set(l.exercise, [...(byExercise.get(l.exercise) ?? []), l]);
  if (!byExercise.size)
    return (
      <Card>
        <Text style={styles.muted}>Nach deinem ersten Training siehst du hier, wie du stärker wirst.</Text>
      </Card>
    );

  return (
    <Card>
      {[...byExercise].map(([id, entries]) => {
        const first = entries[0];
        const last = entries.at(-1)!;
        const change = first.weightKg !== null && last.weightKg !== null ? last.weightKg - first.weightKg : last.reps - first.reps;
        const unit = last.weightKg !== null ? 'kg' : 'Wdh.';
        return (
          <View key={id} style={styles.lift}>
            <View style={styles.liftText}>
              <Text style={styles.label}>{EXERCISE_NAMES.get(id) ?? id}</Text>
              <Text style={styles.muted}>
                {last.weightKg !== null ? `${last.weightKg} kg × ` : ''}
                {last.reps} am {shortDate(last.day)}
              </Text>
            </View>
            {entries.length > 1 ? (
              <View style={styles.spark}>
                <Sparkline values={entries.map((e) => e.weightKg ?? e.reps)} color={change > 0 ? Colors.good : Colors.textMuted} height={30} />
              </View>
            ) : null}
            {entries.length > 1 ? (
              <Text style={[styles.change, change > 0 && styles.up]}>
                {change > 0 ? '+' : ''}
                {change} {unit}
              </Text>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={[styles.stat, shadow]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

function Body() {
  const { state, error, save } = usePlan();
  const overview = useIntervals().data;
  const history = useHistory().data ?? [];
  const [waist, setWaist] = useState('');
  const [weight, setWeight] = useState('');
  const value = (text: string) => Number(text.replace(',', '.'));
  const valid = value(waist) >= 40 && value(weight) >= 30;
  if (!state) return <Loading error={error} />;

  return (
    <>
      <Card>
        <Text style={styles.title}>Check alle 2 Wochen</Text>
        <View style={styles.form}>
          <TextInput style={styles.input} value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="Gewicht kg" placeholderTextColor={Colors.textMuted} />
          <TextInput style={styles.input} value={waist} onChangeText={setWaist} keyboardType="decimal-pad" placeholder="Taille cm" placeholderTextColor={Colors.textMuted} />
        </View>
        <Button
          label="Speichern"
          disabled={!valid}
          onPress={async () => {
            if (await save('body', { waistCm: value(waist), weightKg: value(weight) })) {
              setWaist('');
              setWeight('');
            }
          }}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {state.body.map((b) => (
          <View key={b.day} style={styles.between}>
            <Text style={styles.label}>{shortDate(b.day)}</Text>
            <Text style={styles.label}>
              {b.weightKg ?? '–'} kg · {b.waistCm ?? '–'} cm
            </Text>
          </View>
        ))}
        <Text style={styles.muted}>
          Gewicht gleich, Taille kleiner, Kraft steigt: nichts ändern. Gewicht und Taille steigen: 200 kcal weniger. Gewicht
          fällt schnell und Kraft stagniert: 200 kcal mehr.
        </Text>
      </Card>

      <Card>
        <MetricRow first label="HRV" unit="ms" color={Colors.sleep} history={history.map((d) => d.hrvMs)} />
        <MetricRow label="Ruhepuls" unit="S/min" color={Colors.accent} history={history.map((d) => d.restingHr)} />
        <MetricRow label="Schlaf" color={Colors.sleep} format={duration} history={history.map((d) => d.sleepMinutes)} />
        <MetricRow label="Schritte" color={Colors.steps} history={history.map((d) => d.steps)} />
      </Card>

      {overview ? (
        <View style={styles.stats}>
          <Stat value={overview.weightKg === null ? '–' : `${overview.weightKg} kg`} label="Gewicht" />
          <Stat value={String(overview.vo2max ?? '–')} label="VO2max" />
          <Stat value={overview.fitness?.toFixed(0) ?? '–'} label="Fitness (CTL)" />
          <Stat value={overview.fatigue?.toFixed(0) ?? '–'} label="Ermüdung (ATL)" />
        </View>
      ) : null}
    </>
  );
}

function Activities() {
  const { data, error } = useActivities();
  const [all, setAll] = useState(false);
  if (!data?.length) return <Loading error={error ?? (data ? 'Noch keine Aktivitäten.' : null)} />;
  const shown: Activity[] = all ? data : data.slice(0, 10);
  const from = new Date();
  from.setDate(from.getDate() - 6);
  from.setHours(0, 0, 0, 0);
  const week = data.filter((a) => parseDay(a.date) >= from);
  const total = (pick: (a: Activity) => number | null) => week.reduce((sum, a) => sum + (pick(a) ?? 0), 0);

  return (
    <>
      <Heading>Letzte 7 Tage</Heading>
      <View style={styles.stats}>
        <Stat value={String(week.length)} label="Trainings" />
        <Stat value={duration(total((a) => a.durationMinutes))} label="Trainingszeit" />
        <Stat value={String(total((a) => a.calories))} label="kcal verbrannt" />
      </View>
      <Card>
        {shown.map((a, i) => (
          <ActivityRow key={a.id} activity={a} first={i === 0} />
        ))}
      </Card>
      {!all && data.length > shown.length ? (
        <Pressable onPress={() => setAll(true)} accessibilityRole="button">
          <Text style={styles.more}>Alle {data.length} anzeigen</Text>
        </Pressable>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  muted: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
  error: { color: Colors.accent, fontSize: 14 },
  title: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  label: { color: Colors.text, fontSize: 16 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  stat: { flexBasis: '45%', flexGrow: 1, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 14 },
  statValue: { color: Colors.text, fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'] },
  spark: { width: 64 },
  lift: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  liftText: { flex: 1, gap: 2 },
  change: { color: Colors.textMuted, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  up: { color: Colors.good },
  form: { flexDirection: 'row', gap: Spacing.sm },
  input: { flex: 1, minWidth: 0, height: 52, borderRadius: Radius.sm, backgroundColor: Colors.fill, paddingHorizontal: 12, fontSize: 17, color: Colors.text },
  more: { color: Colors.accent, fontSize: 16, textAlign: 'center', padding: Spacing.sm },
});
