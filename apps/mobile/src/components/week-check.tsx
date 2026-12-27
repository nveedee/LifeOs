import { weeklyReview } from '@lifeos/shared';
import { StyleSheet, Text, View } from 'react-native';
import { Card, Icon } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useCaffeine } from '@/hooks/use-caffeine';
import { useActivities, useHistory } from '@/hooks/use-intervals';
import { today } from '@/hooks/use-plan';
import { useProgress } from '@/hooks/use-progress';

/** Rückblick auf die letzten 7 Tage und höchstens zwei Änderungen für die nächsten. */
export function WeekCheck() {
  const { data, error } = useProgress();
  const history = useHistory(14).data;
  const caffeine = useCaffeine().state;
  const activities = useActivities().data;
  if (!data || !history || !caffeine || !activities)
    return (
      <Card>
        <Text style={styles.muted}>{error ?? 'Wochen-Check lädt …'}</Text>
      </Card>
    );

  const review = weeklyReview({ today: today(), progress: data, sportDays: activities.map((a) => a.date), nights: history, caffeine: caffeine.entries });

  return (
    <Card>
      <View style={styles.between}>
        <Text style={styles.title}>Wochen-Check</Text>
        <Text style={styles.muted}>letzte 7 Tage</Text>
      </View>
      {review.facts.map((f) => (
        <View key={f.label} style={styles.fact}>
          <Icon
            name={f.ok === null ? 'help-circle-outline' : f.ok ? 'check-circle' : 'alert-circle'}
            size={22}
            color={f.ok === null ? Colors.textMuted : f.ok ? Colors.good : Colors.accent}
          />
          <Text style={styles.label}>{f.label}</Text>
          <Text style={styles.value}>{f.value}</Text>
        </View>
      ))}
      {review.up || review.down ? (
        <Text style={styles.muted}>
          Kraft: {review.up} {review.up === 1 ? 'Übung' : 'Übungen'} stärker, {review.down} schwächer.
        </Text>
      ) : null}
      <View style={styles.plan}>
        <Text style={styles.planTitle}>Nächste Woche</Text>
        {review.actions.length ? (
          review.actions.map((a, i) => (
            <Text key={a} style={styles.action}>
              {i + 1}. {a}
            </Text>
          ))
        ) : (
          <Text style={styles.action}>Nichts ändern. Weiter so.</Text>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  muted: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  label: { flex: 1, color: Colors.text, fontSize: 15 },
  value: { color: Colors.text, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  plan: { backgroundColor: Colors.text, borderRadius: Radius.sm, padding: 14, gap: 8 },
  planTitle: { color: '#A9ACB5', fontSize: 13 },
  action: { color: Colors.surface, fontSize: 15, lineHeight: 21 },
});
