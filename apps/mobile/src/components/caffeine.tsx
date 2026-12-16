import { CAFFEINE_LIMIT_MG, caffeineLeft, DRINKS, type SleepGroup, sleepByCaffeine } from '@lifeos/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Bars } from '@/components/bars';
import { CaffeineGraph } from '@/components/caffeine-graph';
import { Button, Card, Heading, Icon } from '@/components/ui';
import { duration, parseDay, weekdayShort } from '@/constants/format';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { timeNow, useCaffeine } from '@/hooks/use-caffeine';
import { useHistory } from '@/hooks/use-intervals';
import { today } from '@/hooks/use-plan';

const isTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
type Caffeine = ReturnType<typeof useCaffeine>;

function summary(caffeine: Caffeine) {
  const entries = caffeine.state?.entries ?? [];
  const day = today();
  return {
    total: entries.filter((e) => e.day === day).reduce((sum, e) => sum + e.mg, 0),
    left: caffeineLeft(entries, day, timeNow()),
    tonight: caffeineLeft(entries, day, '22:00'),
  };
}

function Level({ caffeine }: { caffeine: Caffeine }) {
  const { total, left, tonight } = summary(caffeine);
  return (
    <>
      <View style={styles.between}>
        <Text style={styles.title}>Koffein</Text>
        <Text style={styles.muted}>≈ {left} mg noch im Körper</Text>
      </View>
      <Text style={[styles.big, total > CAFFEINE_LIMIT_MG && { color: Colors.accent }]}>
        {total}
        <Text style={styles.unit}> mg heute</Text>
      </Text>
      <Text style={styles.muted}>
        {total > CAFFEINE_LIMIT_MG
          ? `Über ${CAFFEINE_LIMIT_MG} mg: für heute reicht es.`
          : `Um 22 Uhr noch ≈ ${tonight} mg.`}
      </Text>
    </>
  );
}

/** Kurzfassung für „Heute“: Stand und die zwei häufigsten Getränke. */
export function CaffeineCard() {
  const caffeine = useCaffeine();
  if (!caffeine.state) return null;
  return (
    <Card>
      <Level caffeine={caffeine} />
      {caffeine.error ? <Text style={styles.error}>{caffeine.error}</Text> : null}
      <View style={styles.row}>
        <Button style={styles.flex} variant="soft" icon="coffee" label="Kaffee" onPress={() => caffeine.add('Kaffee', caffeine.state!.settings.coffeeMg)} />
        <Button style={styles.flex} variant="soft" icon="lightning-bolt" label="Energy" onPress={() => caffeine.add('Energy 250 ml', 80)} />
      </View>
    </Card>
  );
}

/** Eintragen, Verlauf, Vergleich mit dem Schlaf und Einstellungen. */
export function CaffeineView() {
  const caffeine = useCaffeine();
  const nights = useHistory(31).data ?? [];
  const [time, setTime] = useState('');
  const { state } = caffeine;
  if (!state)
    return (
      <Card>
        <Text style={styles.muted}>{caffeine.error ?? 'Lädt …'}</Text>
      </Card>
    );

  const day = today();
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(parseDay(day));
    d.setDate(d.getDate() - 13 + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return state.entries.filter((e) => e.day === key).reduce((sum, e) => sum + e.mg, 0) || null;
  });
  const { late, early } = sleepByCaffeine(state.entries, nights, state.settings.since ?? day, day);
  const enough = late.nights >= 3 && early.nights >= 3;

  return (
    <>
      <CaffeineGraph state={state} />

      <Card>
        <View style={styles.between}>
          <Text style={styles.title}>Eintragen</Text>
          <TextInput
            style={styles.time}
            value={time}
            onChangeText={setTime}
            placeholder="jetzt"
            placeholderTextColor={Colors.textMuted}
            accessibilityLabel="Uhrzeit, zum Beispiel 14:30"
          />
        </View>
        <View style={styles.wrap}>
          {DRINKS.map((d) => (
            <Pressable
              key={d.label}
              style={({ pressed }) => [styles.drink, pressed && styles.pressed, time !== '' && !isTime(time) && styles.off]}
              disabled={time !== '' && !isTime(time)}
              onPress={async () => {
                if (await caffeine.add(d.label, d.mg, time || timeNow())) setTime('');
              }}
              accessibilityRole="button"
            >
              <Text style={styles.drinkName}>{d.label}</Text>
              <Text style={styles.muted}>{d.mg} mg</Text>
            </Pressable>
          ))}
        </View>
        {caffeine.error ? <Text style={styles.error}>{caffeine.error}</Text> : null}
      </Card>

      <Card>
        <View style={styles.between}>
          <Text style={styles.title}>14 Tage</Text>
          <Text style={styles.muted}>mg pro Tag</Text>
        </View>
        <Bars values={days} color={Colors.text} height={80} gap={5} />
      </Card>

      <Heading>Koffein und Schlaf</Heading>
      <Card>
        <View style={styles.row}>
          <Night label="Mit Koffein ab 14 Uhr" group={late} />
          <Night label="Ohne" group={early} />
        </View>
        <Text style={styles.muted}>
          {!enough
            ? 'Ab je 3 Nächten in beiden Gruppen lohnt sich der Vergleich.'
            : late.minutes! < early.minutes! - 15
              ? `Nach spätem Koffein schläfst du im Schnitt ${duration(early.minutes! - late.minutes!)} weniger.`
              : 'Bisher kein klarer Unterschied beim Schlaf.'}{' '}
          Das ist ein Zusammenhang, kein Beweis: Training und Wochenende spielen mit.
        </Text>
      </Card>

      <Heading>Letzte Einträge</Heading>
      <Card>
        {state.entries.slice(0, 12).map((e) => (
          <View key={e.id} style={styles.entry}>
            <View style={styles.flex}>
              <Text style={styles.label}>
                {e.label} · {e.mg} mg
              </Text>
              <Text style={styles.muted}>
                {weekdayShort(e.day)} {parseDay(e.day).getDate()}.{parseDay(e.day).getMonth() + 1}. um {e.time}
                {e.auto ? ' · automatisch' : ''}
              </Text>
            </View>
            <Pressable onPress={() => caffeine.remove(e.id)} accessibilityRole="button" accessibilityLabel={`${e.label} löschen`} hitSlop={10}>
              <Icon name="trash-can-outline" size={22} color={Colors.textMuted} />
            </Pressable>
          </View>
        ))}
        {!state.entries.length ? <Text style={styles.muted}>Noch nichts erfasst.</Text> : null}
      </Card>

      <Settings caffeine={caffeine} />
    </>
  );
}

function Night({ label, group }: { label: string; group: SleepGroup }) {
  return (
    <View style={styles.night}>
      <Text style={styles.value}>{group.minutes === null ? '–' : duration(group.minutes)}</Text>
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.muted}>{group.nights === 1 ? '1 Nacht' : `${group.nights} Nächte`}</Text>
    </View>
  );
}

function Settings({ caffeine }: { caffeine: Caffeine }) {
  const settings = caffeine.state!.settings;
  const [wake, setWake] = useState(settings.wakeTime);
  const [mg, setMg] = useState(String(settings.coffeeMg));
  const valid = isTime(wake) && Number(mg) >= 1 && Number(mg) <= 600 && Number.isInteger(Number(mg));
  const save = (auto: boolean) =>
    caffeine.saveSettings({ wakeTime: valid ? wake : settings.wakeTime, coffeeMg: valid ? Number(mg) : settings.coffeeMg, auto });

  return (
    <>
      <Heading>Morgenkaffee</Heading>
      <Card>
        <Pressable style={styles.entry} onPress={() => save(!settings.auto)} accessibilityRole="switch" accessibilityState={{ checked: settings.auto }}>
          <Text style={[styles.label, styles.flex]}>Mo bis Fr automatisch eintragen</Text>
          <Icon name={settings.auto ? 'toggle-switch' : 'toggle-switch-off-outline'} size={40} color={settings.auto ? Colors.good : Colors.textMuted} />
        </Pressable>
        <View style={styles.entry}>
          <Text style={[styles.label, styles.flex]}>Ich stehe auf um</Text>
          <TextInput style={styles.time} value={wake} onChangeText={setWake} accessibilityLabel="Aufstehzeit" />
        </View>
        <View style={styles.entry}>
          <Text style={[styles.label, styles.flex]}>Mein Kaffee hat (mg)</Text>
          <TextInput style={styles.time} value={mg} onChangeText={setMg} keyboardType="number-pad" accessibilityLabel="Milligramm Koffein" />
        </View>
        <Button label="Speichern" variant="soft" disabled={!valid} onPress={() => save(settings.auto)} />
        <Text style={styles.muted}>Eingetragen wird 5 Minuten nach der Aufstehzeit. Ferien oder kein Kaffee: Eintrag löschen.</Text>
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  title: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  muted: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
  error: { color: Colors.accent, fontSize: 14 },
  label: { color: Colors.text, fontSize: 16 },
  big: { color: Colors.text, fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'] },
  unit: { color: Colors.textMuted, fontSize: 17, fontWeight: '500' },
  time: { width: 84, height: 44, borderRadius: Radius.sm, backgroundColor: Colors.fill, textAlign: 'center', fontSize: 17, color: Colors.text },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  drink: { flexBasis: '30%', flexGrow: 1, minHeight: 60, borderRadius: Radius.sm, backgroundColor: Colors.fill, alignItems: 'center', justifyContent: 'center' },
  drinkName: { color: Colors.text, fontSize: 14, fontWeight: '600' },
  pressed: { opacity: 0.5 },
  off: { opacity: 0.4 },
  night: { flex: 1, backgroundColor: Colors.fill, borderRadius: Radius.sm, padding: 12, gap: 2 },
  value: { color: Colors.text, fontSize: 22, fontWeight: '800' },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
