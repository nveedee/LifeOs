import { type Exercise, type SetEntry, suggestWeight } from '@lifeos/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Icon } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';

interface Props {
  exercise: Exercise;
  sets: number;
  done: SetEntry[];
  last: SetEntry[];
  open: boolean;
  onToggle: () => void;
  onSave: (setNo: number, weightKg: number | null, reps: number) => Promise<boolean>;
  onRemove: (setNo: number) => void;
}

const parse = (text: string) => Number(text.replace(',', '.'));

/** Eine Übung; aufgeklappt trägt man den nächsten Satz mit Plus/Minus ein. */
export function ExerciseCard({ exercise, sets, done, last, open, onToggle, onSave, onRemove }: Props) {
  const next = Array.from({ length: sets }, (_, i) => i + 1).find((n) => !done.some((s) => s.setNo === n));
  const previous = done.at(-1);
  const suggestion = previous?.weightKg ?? suggestWeight(exercise, last, sets);
  const [weight, setWeight] = useState<string | null>(null);
  const [reps, setReps] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const weightValue = weight ?? String(suggestion ?? '');
  const repsValue = reps ?? String(last.find((s) => s.setNo === next)?.reps ?? previous?.reps ?? last[0]?.reps ?? exercise.reps[0]);
  const valid = parse(repsValue) > 0 && (weightValue === '' || parse(weightValue) >= 0);
  const unit = exercise.unit === 's' ? 'Sekunden' : 'Wiederholungen';
  const finished = !next;

  return (
    <View style={styles.card}>
      <Pressable style={styles.head} onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={[styles.badge, finished && styles.badgeDone]}>
          {finished ? (
            <Icon name="check" size={20} color={Colors.surface} />
          ) : (
            <Text style={styles.badgeText}>
              {done.length}/{sets}
            </Text>
          )}
        </View>
        <View style={styles.title}>
          <Text style={styles.name}>{exercise.name}</Text>
          <Text style={styles.muted}>
            {sets} × {exercise.reps[0]}–{exercise.reps[1]}
            {exercise.unit ?? ''}
          </Text>
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={24} color={Colors.textMuted} />
      </Pressable>

      {open ? (
        <View style={styles.body}>
          <Text style={styles.muted}>
            {last.length
              ? `Letztes Mal: ${last[0].weightKg ? `${last[0].weightKg} kg × ` : ''}${last.map((s) => s.reps).join(', ')}`
              : 'Noch kein Eintrag von früher'}
          </Text>

          {done.map((s) => (
            <View key={s.setNo} style={styles.doneRow}>
              <Icon name="check-circle" size={20} color={Colors.good} />
              <Text style={styles.doneText}>
                Satz {s.setNo}: {s.weightKg === null ? '' : `${s.weightKg} kg × `}
                {s.reps} {exercise.unit === 's' ? 'Sek.' : 'Wdh.'}
              </Text>
              <Pressable onPress={() => onRemove(s.setNo)} accessibilityRole="button" hitSlop={12}>
                <Text style={styles.undo}>Ändern</Text>
              </Pressable>
            </View>
          ))}

          {next ? (
            <>
              {exercise.weighted ? (
                <Stepper label="Gewicht (kg)" value={weightValue} step={2.5} onChange={setWeight} />
              ) : null}
              <Stepper label={unit} value={repsValue} step={exercise.unit === 's' ? 5 : 1} onChange={setReps} />
              <Button
                label={`Satz ${next} fertig · ${exercise.weighted && weightValue ? `${weightValue} kg × ` : ''}${repsValue}${exercise.unit === 's' ? ' Sek.' : ' Wdh.'}`}
                icon="check"
                disabled={!valid || saving}
                onPress={async () => {
                  setSaving(true);
                  // Die Vorgabe für den nächsten Satz kommt wieder aus dem letzten Training.
                  if (await onSave(next, weightValue === '' ? null : parse(weightValue), parse(repsValue))) setReps(null);
                  setSaving(false);
                }}
              />
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function Stepper({ label, value, step, onChange }: { label: string; value: string; step: number; onChange: (v: string) => void }) {
  const move = (by: number) => onChange(String(Math.max(0, (parse(value) || 0) + by)));
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepLabel}>{label}</Text>
      <Pressable style={styles.step} onPress={() => move(-step)} accessibilityRole="button" accessibilityLabel={`${label} weniger`}>
        <Icon name="minus" size={24} color={Colors.text} />
      </Pressable>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder="–"
        placeholderTextColor={Colors.textMuted}
        selectTextOnFocus
        accessibilityLabel={label}
      />
      <Pressable style={styles.step} onPress={() => move(step)} accessibilityRole="button" accessibilityLabel={`${label} mehr`}>
        <Icon name="plus" size={24} color={Colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, paddingHorizontal: Spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  badge: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.fill, alignItems: 'center', justifyContent: 'center' },
  badgeDone: { backgroundColor: Colors.good },
  badgeText: { color: Colors.text, fontSize: 13, fontWeight: '700' },
  title: { flex: 1, gap: 2 },
  name: { color: Colors.text, fontSize: 17, fontWeight: '600' },
  muted: { color: Colors.textMuted, fontSize: 14 },
  body: { gap: 12, paddingBottom: Spacing.md },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  doneText: { flex: 1, color: Colors.text, fontSize: 15, fontVariant: ['tabular-nums'] },
  undo: { color: Colors.accent, fontSize: 14 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  stepLabel: { flex: 1, color: Colors.textMuted, fontSize: 14 },
  step: { width: 52, height: 52, borderRadius: Radius.sm, backgroundColor: Colors.fill, alignItems: 'center', justifyContent: 'center' },
  input: { width: 80, height: 52, textAlign: 'center', fontSize: 24, fontWeight: '700', color: Colors.text },
});
