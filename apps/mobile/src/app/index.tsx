import { nextWorkout, planWeek, setsFor, sumNutrients, TARGETS, WEEK, WORKOUTS, type DayMetrics } from '@lifeos/shared';
import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActivityRow, sportName } from '@/components/activity-row';
import { CaffeineCard } from '@/components/caffeine';
import { Ring, Sparkline } from '@/components/charts';
import { DayScore } from '@/components/day-score';
import { DaySheet } from '@/components/day-sheet';
import { WeightCard } from '@/components/weight-card';
import { Screen } from '@/components/screen';
import { Button, Card, Heading, Icon, type IconName, ProgressBar, shadow } from '@/components/ui';
import { longDate, number, parseDay } from '@/constants/format';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useEntries } from '@/hooks/use-food';
import { useEnergy } from '@/hooks/use-energy';
import { useHistory } from '@/hooks/use-intervals';
import { today, usePlan } from '@/hooks/use-plan';
import { useProgress } from '@/hooks/use-progress';

const SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

const average = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v !== null);
  return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
};

/** Vorsichtiger Hinweis aus Schlaf und HRV; kein medizinischer Rat. */
function readiness(days: DayMetrics[]) {
  const latest = days.at(-1);
  if (!latest) return null;
  const hrv = average(days.slice(0, -1).map((d) => d.hrvMs));
  const shortNight = latest.sleepMinutes !== null && latest.sleepMinutes < 6.5 * 60;
  const lowHrv = hrv !== null && latest.hrvMs !== null && latest.hrvMs < hrv * 0.85;
  if (shortNight && lowHrv) return 'Kurze Nacht und tiefe HRV: heute lieber einen Gang zurück.';
  if (shortNight) return 'Kurze Nacht. Trainier sauber, keine Rekorde erzwingen.';
  if (lowHrv) return 'HRV unter deinem Schnitt. Hör beim Training auf deinen Körper.';
  return null;
}

/** Montag bis Sonntag der laufenden Woche. */
function WeekStrip({ trained, onDay }: { trained: Set<string>; onDay: (day: string) => void }) {
  const now = parseDay(today());
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return (
    <View style={styles.week}>
      {Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const active = key === today();
        const plan = WEEK[d.getDay()];
        const dot = plan.hockey ? Colors.sleep : 'transparent';
        return (
          <Pressable key={key} style={[styles.day, active && styles.dayActive]} onPress={() => onDay(key)} disabled={key > today()} accessibilityRole="button">
            <Text style={[styles.dayName, active && styles.onDark]}>{SHORT[d.getDay()]}</Text>
            <Text style={[styles.dayNumber, active && styles.onDark]}>{d.getDate()}</Text>
            {trained.has(key) ? <Icon name="check-circle" size={13} color={Colors.good} /> : <View style={[styles.dot, { backgroundColor: dot }]} />}
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TodayScreen() {
  const now = new Date();
  const week = planWeek(now);
  const day = WEEK[now.getDay()];
  const { synced, weightKg, activities, trainings, sport, base, goal } = useEnergy();
  const history = useHistory(14, synced);
  const progress = useProgress().data;
  const { state, error, save } = usePlan();
  const food = useEntries();
  const [openDay, setOpenDay] = useState<string | null>(null);

  const days = history.data ?? [];
  const latest = days.at(-1);
  const protein = Math.round((state?.daily.proteinG ?? 0) + sumNutrients(food.entries).protein);
  const workout = state ? WORKOUTS[nextWorkout(state.sets, state.last)] : null;
  const total = workout ? workout.exercises.reduce((sum, e) => sum + setsFor(e, week), 0) : 0;
  const done = workout && state ? state.sets.filter((s) => workout.exercises.some((e) => e.id === s.exercise)).length : 0;
  const hint = readiness(days);
  // Hat die Uhr heute schon ein Training geliefert, zählt das statt eines Vorschlags.
  const sportToday = trainings.length ? [...new Set(trainings.map((a) => sportName(a.type)))].join(' + ') : null;
  const eaten = Math.round(sumNutrients(food.entries).kcal);
  const left = goal - eaten;
  // Für heute zählen die Werte von diesem Bildschirm, sie sind sofort aktuell.
  const rated = progress?.days.map((d) =>
    d.day === today() ? { ...d, proteinG: protein, kcal: eaten, creatine: state?.daily.creatine ?? d.creatine } : d,
  );
  const lifts = [...(progress?.lifts.filter((l) => l.day !== today()) ?? []), ...(state?.sets.length ? [{ exercise: state.sets[0].exercise, day: today(), weightKg: null, reps: 0 }] : [])];
  const message = error ?? food.error ?? history.error;
  const sleep = latest?.sleepMinutes ?? null;
  const steps = latest?.steps ?? null;

  return (
    <Screen title="Heute" subtitle={`${longDate(now)} · Woche ${week}`}>
      {message ? <Text style={styles.error}>{message}</Text> : null}
      <WeekStrip trained={new Set([...(progress?.lifts.map((l) => l.day) ?? []), ...activities.map((a) => a.date)])} onDay={setOpenDay} />
      {openDay ? <DaySheet start={openDay} onClose={() => setOpenDay(null)} /> : null}

      <View style={[styles.hero, shadow]}>
        <View style={styles.heroTop}>
          <View style={styles.flex}>
            <Text style={styles.heroKicker}>{sportToday ? 'Heute gemacht' : day.hockey ? 'Heute auf dem Plan' : 'Vorschlag fürs Gym'}</Text>
            <Text style={styles.heroTitle}>{sportToday ?? (day.hockey || !workout ? day.label : workout.title)}</Text>
            {sportToday ? (
              <Text style={styles.heroText}>Von deiner Garmin übernommen. Antippen unten für Details.</Text>
            ) : workout ? (
              <Text style={styles.heroText}>{day.hockey ? `Gym geht trotzdem: ${workout.title}` : workout.focus}</Text>
            ) : null}
          </View>
          <View style={styles.heroIcon}>
            <Icon name={day.hockey ? 'hockey-sticks' : 'dumbbell'} size={26} color={Colors.surface} />
          </View>
        </View>
        {workout && !sportToday ? (
          <>
            <ProgressBar value={total ? done / total : 0} track="rgba(255,255,255,0.14)" />
            <Button
              label={done === 0 ? 'Training starten' : done >= total ? 'Geschafft' : `Weiter · ${done}/${total}`}
              icon={done >= total ? 'check' : 'play'}
              onPress={() => router.navigate('/plan')}
            />
          </>
        ) : null}
        {hint ? (
          <View style={styles.hint}>
            <Icon name="information-outline" size={18} color="#FFD9A8" />
            <Text style={styles.hintText}>{hint}</Text>
          </View>
        ) : null}
      </View>

      {rated && state ? <DayScore days={rated} lifts={lifts} metrics={days} activities={activities} weightKg={weightKg} onDay={setOpenDay} /> : null}

      {state ? <WeightCard weights={state.weights ?? []} onSave={(value) => save('weight', { weightKg: value })} /> : null}

      <Card>
        <View style={styles.rings}>
          <Goal value={protein / TARGETS.proteinG} color={Colors.accent} icon="food-drumstick" main={`${protein} g`} label="Protein" onPress={() => router.navigate('/nutrition')} />
          <Goal value={(steps ?? 0) / TARGETS.steps} color={Colors.steps} icon="shoe-print" main={steps === null ? '–' : number(steps)} label="Schritte" />
          <Goal
            value={(sleep ?? 0) / TARGETS.sleepMinutes}
            color={Colors.sleep}
            icon="sleep"
            main={sleep === null ? '–' : `${Math.floor(sleep / 60)}:${String(sleep % 60).padStart(2, '0')} h`}
            label="Schlaf"
          />
        </View>
        {state ? (
          <Pressable
            style={[styles.creatine, state.daily.creatine && styles.creatineOn]}
            onPress={() => save('daily', { ...state.daily, creatine: !state.daily.creatine })}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: state.daily.creatine }}
          >
            <Icon name={state.daily.creatine ? 'check-circle' : 'circle-outline'} size={24} color={state.daily.creatine ? Colors.good : Colors.textMuted} />
            <Text style={styles.creatineText}>Kreatin 3–5 g</Text>
            <Text style={styles.muted}>{state.daily.creatine ? 'Genommen' : 'Antippen'}</Text>
          </Pressable>
        ) : null}
      </Card>

      <Card>
        <Text style={styles.goalLabel}>Kalorien heute</Text>
        <View style={styles.energy}>
          <Energy value={number(eaten)} label="gegessen" />
          <Energy value={number(goal)} label="Ziel" />
          <Energy value={number(Math.abs(left))} label={left < 0 ? 'darüber' : 'übrig'} />
        </View>
        <Text style={styles.muted}>
          Verbrauch geschätzt: {number(base)} Alltag{sport ? ` + ${number(sport)} Training` : ''}. Ziel ist 250 kcal darunter.
        </Text>
        {trainings.map((a) => (
          <ActivityRow key={a.id} activity={a} />
        ))}
      </Card>

      <Button label="Essen erfassen" icon="plus" variant="light" style={shadow} onPress={() => router.navigate('/nutrition')} />
      {now.getDay() === 0 ? <Button label="Wochen-Check ansehen" icon="clipboard-check-outline" onPress={() => router.navigate('/progress' as Href)} /> : null}

      <CaffeineCard />

      <Heading aside="14 Tage">Erholung</Heading>
      <View style={styles.vitals}>
        <Vital label="HRV" value={latest?.hrvMs ?? null} unit="ms" history={days.map((d) => d.hrvMs)} color={Colors.sleep} />
        <Vital label="Ruhepuls" value={latest?.restingHr ?? null} unit="S/min" history={days.map((d) => d.restingHr)} color={Colors.accent} />
      </View>
    </Screen>
  );
}

function Energy({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.flex}>
      <Text style={styles.vitalValue}>{value}</Text>
      <Text style={styles.goalLabel}>{label}</Text>
    </View>
  );
}

function Goal({ value, color, icon, main, label, onPress }: { value: number; color: string; icon: IconName; main: string; label: string; onPress?: () => void }) {
  return (
    <Pressable style={styles.goal} onPress={onPress} disabled={!onPress} accessibilityLabel={`${label}: ${main}`}>
      <Ring value={value} color={color} size={86} width={9}>
        <Icon name={icon} size={24} color={color} />
      </Ring>
      <Text style={styles.goalValue}>{main}</Text>
      <Text style={styles.goalLabel}>{label}</Text>
    </Pressable>
  );
}

function Vital({ label, value, unit, history, color }: { label: string; value: number | null; unit: string; history: (number | null)[]; color: string }) {
  return (
    <Card style={styles.vital}>
      <Text style={styles.goalLabel}>{label}</Text>
      <Text style={styles.vitalValue}>
        {value ?? '–'}
        <Text style={styles.muted}> {unit}</Text>
      </Text>
      <Sparkline values={history} color={color} height={36} />
    </Card>
  );
}

const styles = StyleSheet.create({
  energy: { flexDirection: 'row', gap: Spacing.sm },
  flex: { flex: 1, gap: 2 },
  error: { color: Colors.accent, fontSize: 14 },
  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 8, borderRadius: 18, backgroundColor: Colors.surface },
  dayActive: { backgroundColor: Colors.hero },
  dayName: { color: Colors.textMuted, fontSize: 11, fontWeight: '600' },
  dayNumber: { color: Colors.text, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  onDark: { color: Colors.surface },
  dot: { width: 6, height: 6, borderRadius: 3, marginVertical: 3.5 },
  hero: { backgroundColor: Colors.hero, borderRadius: Radius.md, padding: 20, gap: 14 },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  heroKicker: { color: '#A9A7B0', fontSize: 13, fontWeight: '600' },
  heroTitle: { color: Colors.surface, fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  heroText: { color: '#D3D1D8', fontSize: 14 },
  heroIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  hint: { flexDirection: 'row', gap: Spacing.sm },
  hintText: { flex: 1, color: '#FFD9A8', fontSize: 13, lineHeight: 19 },
  rings: { flexDirection: 'row', justifyContent: 'space-between' },
  goal: { flex: 1, alignItems: 'center', gap: 2 },
  goalValue: { color: Colors.text, fontSize: 17, fontWeight: '800', marginTop: 6, fontVariant: ['tabular-nums'] },
  goalLabel: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },
  creatine: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: Radius.sm, backgroundColor: Colors.fill },
  creatineOn: { backgroundColor: Colors.goodSoft },
  creatineText: { flex: 1, color: Colors.text, fontSize: 15, fontWeight: '700' },
  muted: { color: Colors.textMuted, fontSize: 13, fontWeight: '500' },
  vitals: { flexDirection: 'row', gap: 12 },
  vital: { flex: 1, gap: 6, padding: 16 },
  vitalValue: { color: Colors.text, fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
