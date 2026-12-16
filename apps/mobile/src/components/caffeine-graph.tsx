import { type CaffeineState, caffeineCurve, CURVE_STEP } from '@lifeos/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { Card, Icon } from '@/components/ui';
import { parseDay } from '@/constants/format';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { timeNow } from '@/hooks/use-caffeine';
import { today } from '@/hooks/use-plan';

export const COFFEE = Colors.coffee;
const HEIGHT = 168;
const TOP = 12; // Platz für die Punkte am oberen Rand
const SLEEP_TIME = '23:00';
const CALM_MG = 50; // Faustregel, ab wann Koffein den Schlaf kaum mehr stören dürfte
const HOURS = ['06', '12', '18', '00']; // Die Achse beginnt um 05:00.

// Wischen quer liest Werte ab, Wischen hoch/runter scrollt weiter die Seite.
const scrub = { touchAction: 'pan-y', userSelect: 'none' } as unknown as ViewStyle;

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Koffein im Körper als Kurve: durchgezogen bis jetzt, gestrichelt die Prognose. */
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
  const minutes = h * 60 + m + 5;
  const coffeeAt = `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  const weekday = parseDay(day).getDay();
  const pending = auto && weekday >= 1 && weekday <= 5 && now < coffeeAt && now >= '05:00';
  const entries = [...state.entries, ...(pending ? [{ day, time: coffeeAt, mg: coffeeMg }] : [])];

  const base = caffeineCurve(entries, startDay);
  const points = extra ? caffeineCurve([...entries, { day, time: now, mg: coffeeMg }], startDay) : base;
  const nowIndex = Math.max(0, points.filter((p) => `${p.day} ${p.time}` <= `${day} ${now}`).length - 1);
  const sleepIndex = points.findIndex((p) => p.day === startDay && p.time === SLEEP_TIME);
  const atSleep = points[sleepIndex].mg;
  const shownIndex = picked ?? nowIndex;
  const shown = points[shownIndex];
  // Erster Zeitpunkt ab jetzt, nach dem es unter der Schwelle bleibt.
  const calmIndex = points.findIndex((_, i) => i >= nowIndex && points.slice(i).every((p) => p.mg <= CALM_MG));

  const max = Math.max(120, ...points.map((p) => p.mg)) * 1.1;
  const x = (i: number) => (i / (points.length - 1)) * width;
  const y = (mg: number) => TOP + (1 - mg / max) * (HEIGHT - TOP);
  const path = (from: number, to: number) =>
    points
      .slice(from, to + 1)
      .map((p, i) => `${i ? 'L' : 'M'}${x(from + i).toFixed(1)} ${y(p.mg).toFixed(1)}`)
      .join(' ');
  const area = (from: number, to: number) => `${path(from, to)} L${x(to).toFixed(1)} ${HEIGHT} L${x(from).toFixed(1)} ${HEIGHT} Z`;
  const last = points.length - 1;
  // Ein Sprung nach oben = hier wurde etwas getrunken.
  const doses = points.map((p, i) => (i && p.mg - points[i - 1].mg >= 20 ? i : -1)).filter((i) => i >= 0);

  const pick = (px: number) => {
    if (width) setPicked(Math.min(last, Math.max(0, Math.round((px / width) * last))));
  };

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View>
          <Text style={styles.kicker}>
            {picked === null ? 'Jetzt im Körper' : `Um ${shown.time}${picked > nowIndex ? ' (Prognose)' : ''}`}
          </Text>
          <Text style={styles.hero}>
            {shown.mg}
            <Text style={styles.heroUnit}> mg</Text>
          </Text>
        </View>
        <View style={[styles.status, { backgroundColor: atSleep > CALM_MG ? Colors.accentSoft : Colors.goodSoft }]}>
          <Icon name={atSleep > CALM_MG ? 'alert-circle' : 'weather-night'} size={16} color={atSleep > CALM_MG ? Colors.accent : Colors.good} />
          <Text style={styles.statusText}>{atSleep > CALM_MG ? 'Stört eher den Schlaf' : 'Gut für den Schlaf'}</Text>
        </View>
      </View>

      <View
        style={[styles.chart, scrub]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
        onResponderMove={(e) => pick(e.nativeEvent.locationX)}
        onResponderRelease={() => setPicked(null)}
        onResponderTerminate={() => setPicked(null)}
        accessibilityLabel={`Koffeinverlauf, jetzt ${points[nowIndex].mg} Milligramm, um 23 Uhr ${atSleep} Milligramm`}
      >
        {width ? (
          <View style={styles.pass}>
            <Svg width={width} height={HEIGHT}>
              <Defs>
                <LinearGradient id="coffee" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={COFFEE} stopOpacity="0.28" />
                  <Stop offset="1" stopColor={COFFEE} stopOpacity="0.02" />
                </LinearGradient>
              </Defs>
              <Line x1={0} x2={width} y1={HEIGHT - 0.5} y2={HEIGHT - 0.5} stroke={Colors.line} strokeWidth={1} />
              <Line x1={0} x2={width} y1={y(CALM_MG)} y2={y(CALM_MG)} stroke={Colors.barMuted} strokeWidth={1} strokeDasharray="3 4" />
              <Line x1={x(sleepIndex)} x2={x(sleepIndex)} y1={TOP} y2={HEIGHT} stroke={Colors.sleep} strokeWidth={1} strokeDasharray="3 4" />
              <Path d={area(0, nowIndex)} fill="url(#coffee)" />
              <Path d={area(nowIndex, last)} fill="url(#coffee)" opacity={0.4} />
              <Path d={path(0, nowIndex)} stroke={COFFEE} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
              <Path d={path(nowIndex, last)} stroke={COFFEE} strokeWidth={2} strokeDasharray="4 5" fill="none" strokeLinecap="round" />
              {doses.map((i) => (
                <Circle key={i} cx={x(i)} cy={y(points[i].mg)} r={4} fill={Colors.surface} stroke={COFFEE} strokeWidth={2} />
              ))}
              {picked !== null ? <Line x1={x(picked)} x2={x(picked)} y1={0} y2={HEIGHT} stroke={Colors.textMuted} strokeWidth={1} /> : null}
              <Circle cx={x(shownIndex)} cy={y(shown.mg)} r={6} fill={COFFEE} stroke={Colors.surface} strokeWidth={2.5} />
            </Svg>
            <Text style={[styles.mark, { top: y(CALM_MG) - 16, right: 0 }]}>{CALM_MG} mg</Text>
            <Text style={[styles.mark, { top: 0, left: x(sleepIndex) - 46, width: 42, textAlign: 'right', color: Colors.sleep }]}>Schlaf</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.axis}>
        {HOURS.map((label, i) => (
          <Text key={label} style={[styles.axisLabel, { left: `${((1 + i * 6) / 24) * 100}%` }]}>
            {label}
          </Text>
        ))}
      </View>

      <View style={styles.stats}>
        <Stat label="um 23 Uhr" value={`${atSleep} mg`} />
        <View style={styles.rule} />
        <Stat label={`unter ${CALM_MG} mg`} value={calmIndex < 0 ? 'nach 05:00' : calmIndex === nowIndex ? 'jetzt' : points[calmIndex].time} />
        <View style={styles.rule} />
        <Stat label="heute getrunken" value={`${state.entries.filter((e) => e.day === day).reduce((s, e) => s + e.mg, 0)} mg`} />
      </View>

      <Pressable style={styles.what} onPress={() => setExtra((v) => !v)} accessibilityRole="switch" accessibilityState={{ checked: extra }}>
        <Text style={styles.whatText}>Noch einen Kaffee simulieren</Text>
        <Icon name={extra ? 'toggle-switch' : 'toggle-switch-off-outline'} size={38} color={extra ? COFFEE : Colors.barMuted} />
      </Pressable>
      <Text style={styles.foot}>Schätzung mit 5 h Halbwertszeit, ein Wert alle {CURVE_STEP} Minuten.</Text>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 20, gap: 14 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.sm },
  kicker: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },
  hero: { color: Colors.text, fontSize: 52, fontWeight: '800', letterSpacing: -1.5 },
  heroUnit: { color: Colors.textMuted, fontSize: 18, fontWeight: '600', letterSpacing: 0 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  statusText: { color: Colors.text, fontSize: 12, fontWeight: '600' },
  chart: { height: HEIGHT },
  pass: { pointerEvents: 'none' },
  mark: { position: 'absolute', color: Colors.textMuted, fontSize: 11 },
  axis: { height: 14, marginTop: -8 },
  axisLabel: { position: 'absolute', width: 24, marginLeft: -12, textAlign: 'center', color: Colors.textMuted, fontSize: 11 },
  stats: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.line, paddingTop: 14 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { color: Colors.text, fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  statLabel: { color: Colors.textMuted, fontSize: 12 },
  rule: { width: StyleSheet.hairlineWidth, backgroundColor: Colors.line },
  what: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingLeft: 14, paddingRight: 8, borderRadius: Radius.sm, backgroundColor: Colors.fill },
  whatText: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  foot: { color: Colors.textMuted, fontSize: 12, textAlign: 'center' },
});
