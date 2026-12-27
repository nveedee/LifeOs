import type { ActivityDetail } from '@lifeos/shared';
import { StyleSheet, Text, View } from 'react-native';
import { Sparkline } from '@/components/charts';
import { Line, Sheet } from '@/components/sheet';
import { Card, ProgressBar } from '@/components/ui';
import { duration, longDate, parseDay } from '@/constants/format';
import { Colors } from '@/constants/theme';
import { useApi } from '@/hooks/use-intervals';

/** Alle Werte eines Trainings mit Pulsverlauf und Zeit je Pulszone. */
export function ActivitySheet({ id, name, onClose }: { id: string; name: string; onClose: () => void }) {
  const { data: a, error } = useApi<ActivityDetail>(`/api/intervals/activities/${encodeURIComponent(id)}`);
  const longest = Math.max(1, ...(a?.zoneSeconds ?? []));
  // Laufen und Gehen in Minuten je Kilometer, alles andere in km/h.
  const speed = () => {
    if (!a?.distanceKm || !a.durationMinutes) return null;
    if (!/run|walk|hike/i.test(a.type)) return ['Tempo', `${((a.distanceKm * 60) / a.durationMinutes).toFixed(1)} km/h`];
    const seconds = Math.round((a.durationMinutes * 60) / a.distanceKm);
    return ['Pace', `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} /km`];
  };
  const pace = speed();

  return (
    <Sheet title={name} onClose={onClose}>
      {!a ? (
        <Text style={styles.muted}>{error ?? 'Lädt …'}</Text>
      ) : (
        <>
          <Text style={styles.muted}>
            {longDate(parseDay(a.date))}
            {a.startTime ? ` · ${a.startTime} Uhr` : ''}
          </Text>
          <Card>
            {a.durationMinutes !== null ? <Line label="Dauer" value={duration(a.durationMinutes)} /> : null}
            {a.distanceKm ? <Line label="Distanz" value={`${a.distanceKm.toFixed(2)} km`} /> : null}
            {pace ? <Line label={pace[0]} value={pace[1]} /> : null}
            {a.calories ? <Line label="Kalorien" value={`${a.calories} kcal`} /> : null}
            {a.avgHr ? <Line label="Puls im Schnitt" value={String(a.avgHr)} /> : null}
            {a.maxHr ? <Line label="Puls maximal" value={String(a.maxHr)} /> : null}
            {a.elevationM ? <Line label="Höhenmeter" value={`${a.elevationM} m`} /> : null}
            {a.trainingLoad ? <Line label="Trainingsbelastung" value={String(a.trainingLoad)} /> : null}
          </Card>

          {a.heart.length > 1 ? (
            <Card>
              <Text style={styles.title}>Pulsverlauf</Text>
              <Sparkline values={a.heart} color={Colors.accent} height={90} />
            </Card>
          ) : null}

          {a.zoneSeconds.some((s) => s > 0) ? (
            <Card>
              <Text style={styles.title}>Pulszonen</Text>
              {a.zoneSeconds.map((seconds, i) =>
                seconds ? (
                  <View key={i} style={styles.zone}>
                    <Line label={`Zone ${i + 1}`} value={seconds < 60 ? `${seconds} s` : duration(Math.round(seconds / 60))} />
                    <ProgressBar value={seconds / longest} />
                  </View>
                ) : null,
              )}
            </Card>
          ) : null}
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  muted: { color: Colors.textMuted, fontSize: 14 },
  title: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  zone: { gap: 6 },
});
