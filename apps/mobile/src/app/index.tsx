import { planWeek, setsFor, sumNutrients, TARGETS, WEEK, WORKOUTS, type DayMetrics } from '@lifeos/shared';
import { type Href, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CaffeineCard } from '@/components/caffeine';
import { Screen } from '@/components/screen';
import { Button, Card, Icon, type IconName, ProgressBar } from '@/components/ui';
import { duration, longDate, number } from '@/constants/format';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useEntries } from '@/hooks/use-food';
import { useHistory } from '@/hooks/use-intervals';
import { usePlan } from '@/hooks/use-plan';

const average = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v !== null);
  return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
};

/** Vorsichtiger Hinweis aus Schlaf und HRV; kein medizinischer Rat. */
function readiness(days: DayMetrics[]) {
  const today = days.at(-1);
  if (!today) return null;
  const hrv = average(days.slice(0, -1).map((d) => d.hrvMs));
  const shortNight = today.sleepMinutes !== null && today.sleepMinutes < 6.5 * 60;
  const lowHrv = hrv !== null && today.hrvMs !== null && today.hrvMs < hrv * 0.85;
  if (shortNight && lowHrv) return 'Kurze Nacht und tiefe HRV: heute lieber einen Gang zurück.';
  if (shortNight) return 'Kurze Nacht. Trainier sauber, keine Rekorde erzwingen.';
  if (lowHrv) return 'HRV unter deinem Schnitt. Hör beim Training auf deinen Körper.';
  return null;
}

export default function TodayScreen() {
  const now = new Date();
  const week = planWeek(now);
  const day = WEEK[now.getDay()];
  const history = useHistory();
  const { state, error, save } = usePlan();
  const food = useEntries();

  const days = history.data ?? [];
  const latest = days.at(-1);
  const eaten = sumNutrients(food.entries);
  const protein = Math.round((state?.daily.proteinG ?? 0) + eaten.protein);
  const open = Math.max(0, TARGETS.proteinG - protein);
  const workout = day.workout ? WORKOUTS[day.workout] : null;
  const total = workout ? workout.exercises.reduce((sum, e) => sum + setsFor(e, week), 0) : 0;
  const done = workout && state ? state.sets.filter((s) => workout.exercises.some((e) => e.id === s.exercise)).length : 0;
  const hint = readiness(days);
  const message = error ?? food.error ?? history.error;

  return (
    <Screen title="Heute" subtitle={`${longDate(now)} · Woche ${week}`}>
      {message ? <Text style={styles.error}>{message}</Text> : null}

      <View style={styles.hero}>
        <Text style={styles.heroKicker}>{workout ? 'Training' : 'Heute auf dem Plan'}</Text>
        <Text style={styles.heroTitle}>{day.label}</Text>
        {workout ? (
          <>
            <Text style={styles.heroText}>
              {workout.focus} · {done} von {total} Sätzen
            </Text>
            <ProgressBar value={total ? done / total : 0} />
            <Button
              label={done === 0 ? 'Training starten' : done >= total ? 'Geschafft ansehen' : 'Weitermachen'}
              icon={done >= total ? 'check' : 'play'}
              onPress={() => router.navigate('/plan')}
            />
          </>
        ) : null}
        {hint ? <Text style={styles.heroHint}>{hint}</Text> : null}
      </View>

      <Card>
        <View style={styles.between}>
          <Text style={styles.cardTitle}>Protein</Text>
          <Text style={styles.muted}>{number(eaten.kcal)} kcal erfasst</Text>
        </View>
        <Text style={styles.big}>
          {protein}
          <Text style={styles.bigUnit}> / {TARGETS.proteinG} g</Text>
        </Text>
        <ProgressBar value={protein / TARGETS.proteinG} color={open ? Colors.accent : Colors.good} />
        <Text style={styles.muted}>{open ? `Noch ${open} g` : 'Ziel erreicht'}</Text>
        <Button label="Essen erfassen" icon="plus" variant="soft" onPress={() => router.navigate('/nutrition')} />
      </Card>

      {state ? (
        <Pressable
          style={[styles.toggle, state.daily.creatine && styles.toggleOn]}
          onPress={() => save('daily', { ...state.daily, creatine: !state.daily.creatine })}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: state.daily.creatine }}
        >
          <Icon
            name={state.daily.creatine ? 'check-circle' : 'circle-outline'}
            size={28}
            color={state.daily.creatine ? Colors.good : Colors.textMuted}
          />
          <Text style={styles.toggleText}>Kreatin 3–5 g</Text>
          <Text style={styles.muted}>{state.daily.creatine ? 'Genommen' : 'Antippen'}</Text>
        </Pressable>
      ) : null}

      {now.getDay() === 0 ? <Button label="Wochen-Check ansehen" icon="clipboard-check-outline" onPress={() => router.navigate('/progress' as Href)} /> : null}

      <CaffeineCard />

      <View style={styles.tiles}>
        <Tile
          icon="sleep"
          label="Schlaf"
          value={latest?.sleepMinutes == null ? '–' : duration(latest.sleepMinutes)}
          good={(latest?.sleepMinutes ?? 0) >= TARGETS.sleepMinutes}
        />
        <Tile
          icon="shoe-print"
          label="Schritte"
          value={latest?.steps == null ? '–' : number(latest.steps)}
          good={(latest?.steps ?? 0) >= TARGETS.steps}
        />
        <Tile icon="heart-pulse" label="HRV" value={latest?.hrvMs == null ? '–' : `${latest.hrvMs} ms`} />
        <Tile icon="heart-outline" label="Ruhepuls" value={latest?.restingHr == null ? '–' : `${latest.restingHr}`} />
      </View>
    </Screen>
  );
}

function Tile({ icon, label, value, good }: { icon: IconName; label: string; value: string; good?: boolean }) {
  return (
    <View style={styles.tile}>
      <View style={styles.tileHead}>
        <Icon name={icon} size={18} color={good ? Colors.good : Colors.textMuted} />
        <Text style={styles.muted}>{label}</Text>
      </View>
      <Text style={[styles.tileValue, good && { color: Colors.good }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  error: { color: Colors.accent, fontSize: 14 },
  hero: { backgroundColor: Colors.text, borderRadius: Radius.md, padding: 20, gap: 10 },
  heroKicker: { color: '#A9ACB5', fontSize: 14 },
  heroTitle: { color: Colors.surface, fontSize: 26, fontWeight: '700' },
  heroText: { color: '#D4D6DC', fontSize: 15 },
  heroHint: { color: '#FFD9A8', fontSize: 14, lineHeight: 20 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  cardTitle: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  muted: { color: Colors.textMuted, fontSize: 14 },
  big: { color: Colors.text, fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'] },
  bigUnit: { color: Colors.textMuted, fontSize: 18, fontWeight: '500' },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  toggleOn: { backgroundColor: Colors.goodSoft },
  toggleText: { flex: 1, color: Colors.text, fontSize: 16, fontWeight: '600' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexBasis: '45%', flexGrow: 1, backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 14, gap: 6 },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tileValue: { color: Colors.text, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
