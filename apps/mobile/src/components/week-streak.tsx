import { weekStreak } from '@lifeos/shared';
import { StyleSheet, Text, View } from 'react-native';
import { Card, Icon, ProgressBar } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { today } from '@/hooks/use-plan';

/** Sport diese Woche und wie viele Wochen nacheinander das Ziel erreicht wurde. */
export function WeekStreak({ sportDays }: { sportDays: string[] }) {
  const { thisWeek, streak, goal } = weekStreak(sportDays, today());
  const reached = thisWeek >= goal;
  return (
    <Card>
      <View style={styles.row}>
        <Icon name="fire" size={28} color={streak ? Colors.accent : Colors.textMuted} />
        <View style={styles.flex}>
          <Text style={styles.title}>{streak ? `${streak} ${streak === 1 ? 'Woche' : 'Wochen'} in Folge` : 'Starte deine Serie'}</Text>
          <Text style={styles.muted}>
            {thisWeek} von {goal} Sporttagen diese Woche{reached ? '. Geschafft!' : ''}
          </Text>
        </View>
      </View>
      <ProgressBar value={thisWeek / goal} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1, gap: 2 },
  title: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  muted: { color: Colors.textMuted, fontSize: 14 },
});
