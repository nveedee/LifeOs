import { TARGETS } from '@lifeos/shared';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Bars } from '@/components/bars';
import { CaffeineView } from '@/components/caffeine';
import { DaySheet } from '@/components/day-sheet';
import { MetricRow } from '@/components/metric-row';
import { Stat } from '@/components/stat';
import { Screen } from '@/components/screen';
import { Button, Card, Segmented, shadow } from '@/components/ui';
import { WeekCheck } from '@/components/week-check';
import { duration, parseDay } from '@/constants/format';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useHistory, useIntervals } from '@/hooks/use-intervals';
import { today, usePlan } from '@/hooks/use-plan';
import { useProgress } from '@/hooks/use-progress';

const shortDate = (day: string) => `${parseDay(day).getDate()}.${parseDay(day).getMonth() + 1}.`;

export default function ProgressScreen() {
  const [view, setView] = useState<'progress' | 'caffeine' | 'body'>('progress');
  return (
    <Screen title="Verlauf">
      <Segmented
        options={[
          ['progress', 'Fortschritt'],
          ['caffeine', 'Koffein'],
          ['body', 'Körper'],
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'progress' ? <Overview /> : view === 'caffeine' ? <CaffeineView /> : <Body />}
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
    </>
  );
}

function Body() {
  const { state, error, save } = usePlan();
  const overview = useIntervals().data;
  const history = useHistory().data ?? [];
  const [waist, setWaist] = useState('');
  const [typed, setWeight] = useState<string | null>(null);
  const value = (text: string) => Number(text.replace(',', '.'));
  // Das letzte Gewicht ist schon eingesetzt, aber nur wenn es höchstens eine Woche alt ist:
  // sonst würde beim Speichern ein veralteter Wert als heutiger eingetragen.
  const latest = state?.weights.at(-1);
  const recent = latest && Date.parse(today()) - Date.parse(latest.day) <= 7 * 86_400_000;
  const weight = typed ?? (recent ? String(latest.weightKg) : '');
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
              setWeight(null);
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
          Gewicht gleich, Taille kleiner: nichts ändern. Gewicht und Taille steigen: 200 kcal weniger. Gewicht fällt schnell:
          200 kcal mehr.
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

const styles = StyleSheet.create({
  muted: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
  error: { color: Colors.accent, fontSize: 14 },
  title: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  label: { color: Colors.text, fontSize: 16 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  form: { flexDirection: 'row', gap: Spacing.sm },
  input: { flex: 1, minWidth: 0, height: 52, borderRadius: Radius.sm, backgroundColor: Colors.fill, paddingHorizontal: 12, fontSize: 17, color: Colors.text },
});
