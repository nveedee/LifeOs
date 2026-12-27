import { nextWorkout, planWeek, reserveFor, setsFor, WEEK, type WorkoutId, WORKOUTS } from '@lifeos/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ExerciseCard } from '@/components/exercise-card';
import { Ring } from '@/components/charts';
import { RestTimer } from '@/components/rest-timer';
import { Screen } from '@/components/screen';
import { Card, Heading, Segmented } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { usePlan } from '@/hooks/use-plan';

const DAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export default function TrainingScreen() {
  const now = new Date();
  const week = planWeek(now);
  const [picked, setSelected] = useState<WorkoutId | null>(null);
  const [chosen, setChosen] = useState<string | null>(null); // von Hand auf- oder zugeklappt
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const { state, error, save } = usePlan();
  const selected = picked ?? nextWorkout(state?.sets ?? [], state?.last ?? []);
  const workout = WORKOUTS[selected];
  const hockeyTomorrow = WEEK[(now.getDay() + 1) % 7].hockey;

  const done = (id: string) => state?.sets.filter((s) => s.exercise === id) ?? [];
  const total = workout.exercises.reduce((sum, e) => sum + setsFor(e, week), 0);
  const finished = workout.exercises.reduce((sum, e) => sum + Math.min(done(e.id).length, setsFor(e, week)), 0);
  // Ohne eigene Wahl ist die erste unfertige Übung offen.
  const current = workout.exercises.find((e) => done(e.id).length < setsFor(e, week))?.id ?? '';
  const open = chosen ?? current;

  return (
    <Screen
      title="Training"
      subtitle={`Woche ${week} von 12`}
      footer={restUntil ? <RestTimer until={restUntil} onChange={setRestUntil} /> : null}
    >
      <Segmented
        options={[
          ['push', 'Push'],
          ['pull', 'Pull'],
          ['legs', 'Beine'],
        ]}
        value={selected}
        onChange={(id) => {
          setSelected(id);
          setChosen(null);
        }}
      />

      <Card style={styles.summary}>
        <Ring value={finished / total} color={finished === total ? Colors.good : Colors.accent} size={84} width={9}>
          <Text style={styles.count}>
            {finished}/{total}
          </Text>
        </Ring>
        <View style={styles.flex}>
          <Text style={styles.focus}>{workout.focus}</Text>
          <Text style={styles.muted}>{finished === total ? 'Alles erledigt. Stark.' : `${reserveFor(week)}. Pause startet von selbst.`}</Text>
        </View>
      </Card>

      {selected === 'legs' && hockeyTomorrow ? (
        <Text style={styles.muted}>Morgen ist Unihockey: Beine heute lieber leichter oder Push/Pull.</Text>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {state ? (
        workout.exercises.map((exercise) => (
          <ExerciseCard
            key={`${selected}-${exercise.id}`}
            exercise={exercise}
            sets={setsFor(exercise, week)}
            done={done(exercise.id)}
            last={state.last.filter((s) => s.exercise === exercise.id)}
            open={open === exercise.id}
            onToggle={() => setChosen(open === exercise.id ? '' : exercise.id)}
            onSave={async (setNo, weightKg, reps) => {
              const ok = await save('sets', { exercise: exercise.id, setNo, weightKg, reps });
              if (ok) {
                setRestUntil(Date.now() + (exercise.main ? 150 : 90) * 1000);
                // Nach dem letzten Satz von selbst zur nächsten Übung.
                setChosen(done(exercise.id).length + 1 >= setsFor(exercise, week) ? null : exercise.id);
              }
              return ok;
            }}
            onRemove={(setNo) => save('sets', { exercise: exercise.id, setNo }, 'DELETE')}
          />
        ))
      ) : !error ? (
        <Card>
          <Text style={styles.muted}>Lädt …</Text>
        </Card>
      ) : null}

      <Heading>Diese Woche</Heading>
      <Card>
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <View key={d} style={styles.dayRow}>
            <Text style={[styles.dayName, d === now.getDay() && styles.today]}>{DAYS[d]}</Text>
            <Text style={[styles.day, d === now.getDay() && styles.today]}>{WEEK[d].label}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  flex: { flex: 1, gap: 4 },
  count: { color: Colors.text, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  focus: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  muted: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
  error: { color: Colors.accent, fontSize: 14 },
  dayRow: { flexDirection: 'row', gap: Spacing.md },
  dayName: { width: 28, color: Colors.textMuted, fontSize: 15 },
  day: { color: Colors.text, fontSize: 15 },
  today: { color: Colors.accent, fontWeight: '700' },
});
