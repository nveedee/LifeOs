import { type CaffeineState, caffeineCurve, CURVE_STEP } from '@lifeos/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Icon } from '@/components/ui';
import { parseDay } from '@/constants/format';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { timeNow } from '@/hooks/use-caffeine';
import { today } from '@/hooks/use-plan';

const HEIGHT = 140;
const SLEEP_TIME = '23:00';
const CALM_MG = 50; // Faustregel, ab wann Koffein den Schlaf kaum mehr stören dürfte
const AXIS = ['05', '11', '17', '23', '05'];

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Koffein im Körper über den Tag, mit Prognose. Antippen oder Wischen zeigt einzelne Zeitpunkte. */
export function CaffeineGraph({ state }: { state: CaffeineState }) {
  const [extra, setExtra] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [width, setWidth] = useState(0);

  const day = today();
  const now = timeNow();
  // Nach Mitternacht gehört die Zeit noch zum Vortag.
  const yesterday = new Date(parseDay(day));
  yesterday.setDate(yesterday.getDate() - 1);
  const startDay = now < '05:00' ? dayKey(yesterday) : day;

  // Der Morgenkaffee zählt schon in der Prognose, bevor er eingetragen ist.
  const { auto, wakeTime, coffeeMg } = state.settings;
  const [h, m] = wakeTime.split(':').map(Number);
  const coffeeAt = `${String(Math.floor((h * 60 + m + 5) / 60) % 24).padStart(2, '0')}:${String((m + 5) % 60).padStart(2, '0')}`;
  const weekday = parseDay(day).getDay();
  const pending = auto && weekday >= 1 && weekday <= 5 && now < coffeeAt && now >= '05:00';
  const entries = [
    ...state.entries,
    ...(pending ? [{ day, time: coffeeAt, mg: coffeeMg }] : []),
  ];
  const withExtra = [...entries, { day, time: now, mg: coffeeMg }];

  const points = caffeineCurve(extra ? withExtra : entries, startDay);
  const base = caffeineCurve(entries, startDay);
  const stamp = (p: { day: string; time: string }) => `${p.day} ${p.time}`;
  const nowIndex = Math.max(0, points.filter((p) => stamp(p) <= `${day} ${now}`).length - 1);
  const sleepIndex = points.findIndex((p) => p.day === startDay && p.time === SLEEP_TIME);
  const max = Math.max(150, ...points.map((p) => p.mg));
  const shown = points[picked ?? nowIndex];
  // Erster Zeitpunkt ab jetzt, nach dem es unter der Schwelle bleibt.
  const calmIndex = points.findIndex((_, i) => i >= nowIndex && points.slice(i).every((p) => p.mg <= CALM_MG));

  const pick = (x: number) => {
    if (width) setPicked(Math.min(points.length - 1, Math.max(0, Math.round((x / width) * (points.length - 1)))));
  };

  return (
    <Card>
      <View style={styles.between}>
        <Text style={styles.title}>Im Körper</Text>
        <Text style={styles.muted}>
          {picked === null ? 'jetzt' : `${shown.time}${picked > nowIndex ? ' · Prognose' : ''}`}
        </Text>
      </View>
      <Text style={styles.big}>
        ≈ {shown.mg}
        <Text style={styles.unit}> mg</Text>
      </Text>

      <View
        style={styles.chart}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
        onResponderMove={(e) => pick(e.nativeEvent.locationX)}
      >
        <View style={styles.columns}>
          {points.map((p, i) => (
            <View key={i} style={styles.column}>
              <View
                style={{
                  height: Math.max(p.mg ? 2 : 0, (p.mg / max) * HEIGHT),
                  backgroundColor: i <= nowIndex ? Colors.text : extra && p.mg > base[i].mg ? '#F0A29C' : Colors.barMuted,
                }}
              />
            </View>
          ))}
        </View>
        <View style={[styles.threshold, { bottom: (CALM_MG / max) * HEIGHT }]} />
        <View style={[styles.marker, { left: `${(nowIndex / points.length) * 100}%`, backgroundColor: Colors.accent }]} />
        <View style={[styles.marker, { left: `${(sleepIndex / points.length) * 100}%`, backgroundColor: Colors.sleep }]} />
        {picked !== null ? <View style={[styles.marker, { left: `${(picked / points.length) * 100}%`, backgroundColor: Colors.textMuted }]} /> : null}
      </View>
      <View style={styles.between}>
        {AXIS.map((label, i) => (
          <Text key={i} style={styles.axis}>
            {label}
          </Text>
        ))}
      </View>

      <View style={styles.facts}>
        <Fact label={`Beim Schlafen (${SLEEP_TIME})`} value={`≈ ${points[sleepIndex].mg} mg`} warn={points[sleepIndex].mg > CALM_MG} />
        <Fact
          label={`Unter ${CALM_MG} mg`}
          value={calmIndex < 0 ? 'nach 05:00' : calmIndex === nowIndex ? 'schon jetzt' : `ab ${points[calmIndex].time}`}
        />
      </View>

      <Pressable
        style={[styles.what, extra && styles.whatOn]}
        onPress={() => setExtra((v) => !v)}
        accessibilityRole="switch"
        accessibilityState={{ checked: extra }}
      >
        <Icon name={extra ? 'check-circle' : 'plus-circle-outline'} size={22} color={extra ? Colors.accent : Colors.text} />
        <Text style={styles.whatText}>Was wäre mit noch einem Kaffee jetzt?</Text>
      </Pressable>
      <Text style={styles.muted}>
        Schätzung mit 5 Stunden Halbwertszeit; bei dir können es 3 bis 7 sein. Blaue Linie: Schlafenszeit, gestrichelt:{' '}
        {CALM_MG} mg. Ein Punkt alle {CURVE_STEP} Minuten.
      </Text>
    </Card>
  );
}

function Fact({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View style={styles.fact}>
      <Text style={[styles.value, warn && { color: Colors.accent }]}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  muted: { color: Colors.textMuted, fontSize: 13, lineHeight: 19 },
  big: { color: Colors.text, fontSize: 40, fontWeight: '800', fontVariant: ['tabular-nums'] },
  unit: { color: Colors.textMuted, fontSize: 17, fontWeight: '500' },
  chart: { height: HEIGHT },
  columns: { flexDirection: 'row', alignItems: 'flex-end', height: HEIGHT, pointerEvents: 'none' },
  column: { flex: 1, height: HEIGHT, justifyContent: 'flex-end' },
  threshold: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: Colors.textMuted, opacity: 0.6, pointerEvents: 'none' },
  marker: { position: 'absolute', top: 0, bottom: 0, width: 2, pointerEvents: 'none' },
  axis: { color: Colors.textMuted, fontSize: 12 },
  facts: { flexDirection: 'row', gap: 12 },
  fact: { flex: 1, backgroundColor: Colors.fill, borderRadius: Radius.sm, padding: 12, gap: 2 },
  value: { color: Colors.text, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  what: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 48, paddingHorizontal: 14, borderRadius: Radius.sm, backgroundColor: Colors.fill },
  whatOn: { backgroundColor: Colors.accentSoft },
  whatText: { flex: 1, color: Colors.text, fontSize: 15, fontWeight: '600' },
});
