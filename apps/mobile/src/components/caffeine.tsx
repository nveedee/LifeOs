import { CAFFEINE_LIMIT_MG, type CaffeineEntry, caffeineLeft, DRINKS, MATE, type SleepGroup, sleepByCaffeine } from '@lifeos/shared';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CaffeineGraph, COFFEE } from '@/components/caffeine-graph';
import { Button, Card, Heading, Icon, type IconName } from '@/components/ui';
import { duration, parseDay, weekdayShort } from '@/constants/format';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { timeNow, useCaffeine } from '@/hooks/use-caffeine';
import { useHistory } from '@/hooks/use-intervals';
import { today } from '@/hooks/use-plan';

const isTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
type Caffeine = ReturnType<typeof useCaffeine>;

const iconFor = (label: string): IconName =>
  /mate/i.test(label) ? 'leaf' : /energy/i.test(label) ? 'lightning-bolt' : /cola/i.test(label) ? 'bottle-soda-classic' : /tee/i.test(label) ? 'tea' : /pre-/i.test(label) ? 'dumbbell' : 'coffee';

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function MateChoice({ onPick, onCancel, disabled }: { onPick: (label: string, mg: number) => void; onCancel: () => void; disabled?: boolean }) {
  return (
    <View style={styles.row}>
      {MATE.map((m) => (
        <Button key={m.name} style={styles.flex} variant="soft" disabled={disabled} label={`${m.name} · ${m.mg} mg`} onPress={() => onPick(m.label, m.mg)} />
      ))}
      <Pressable style={styles.cancel} onPress={onCancel} accessibilityRole="button" accessibilityLabel="Abbrechen">
        <Icon name="close" size={20} color={Colors.textMuted} />
      </Pressable>
    </View>
  );
}

/** Kurzfassung für „Heute“: Stand und die zwei häufigsten Getränke. */
export function CaffeineCard() {
  const caffeine = useCaffeine();
  const [mate, setMate] = useState(false);
  if (!caffeine.state) return null;
  const day = today();
  const { entries, settings } = caffeine.state;
  const total = entries.filter((e) => e.day === day).reduce((sum, e) => sum + e.mg, 0);
  return (
    <Card>
      <View style={styles.between}>
        <Text style={styles.title}>Koffein</Text>
        <Text style={styles.muted}>≈ {caffeineLeft(entries, day, timeNow())} mg im Körper</Text>
      </View>
      <Text style={[styles.big, total > CAFFEINE_LIMIT_MG && { color: Colors.accent }]}>
        {total}
        <Text style={styles.unit}> mg heute</Text>
      </Text>
      {caffeine.error ? <Text style={styles.error}>{caffeine.error}</Text> : null}
      {mate ? (
        <MateChoice
          onPick={(label, mg) => {
            setMate(false);
            caffeine.add(label, mg);
          }}
          onCancel={() => setMate(false)}
        />
      ) : (
        <View style={styles.row}>
          <Button style={styles.flex} variant="soft" icon="coffee" label="Kaffee" onPress={() => caffeine.add('Kaffee', settings.coffeeMg)} />
          <Button style={styles.flex} variant="soft" icon="leaf" label="El Tony" onPress={() => setMate(true)} />
        </View>
      )}
    </Card>
  );
}

/** Kurve, Eintragen, Verlauf, Vergleich mit dem Schlaf und Einstellungen. */
export function CaffeineView() {
  const caffeine = useCaffeine();
  const nights = useHistory(31).data ?? [];
  const { state } = caffeine;
  if (!state)
    return (
      <Card>
        <Text style={styles.muted}>{caffeine.error ?? 'Lädt …'}</Text>
      </Card>
    );
  const day = today();
  const { late, early } = sleepByCaffeine(state.entries, nights, state.settings.since ?? day, day);

  return (
    <>
      <CaffeineGraph state={state} />
      <Add caffeine={caffeine} />
      <Entries caffeine={caffeine} entries={state.entries} />
      <Days entries={state.entries} />
      <Sleep late={late} early={early} />
      <Settings caffeine={caffeine} />
    </>
  );
}

function Add({ caffeine }: { caffeine: Caffeine }) {
  const [time, setTime] = useState('');
  const invalid = time !== '' && !isTime(time);
  const [mate, setMate] = useState(false);
  const log = async (label: string, mg: number) => {
    setMate(false);
    if (await caffeine.add(label, mg, time || timeNow())) setTime('');
  };
  return (
    <>
      <View style={styles.sectionHead}>
        <Text style={styles.section}>Hinzufügen</Text>
        <TextInput
          style={[styles.time, invalid && { color: Colors.accent }]}
          value={time}
          onChangeText={setTime}
          placeholder="Jetzt"
          placeholderTextColor={Colors.textMuted}
          accessibilityLabel="Uhrzeit, zum Beispiel 14:30"
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.drinks}>
        {[DRINKS[0], { label: 'El Tony', mg: null }, ...DRINKS.slice(1)].map((d) => (
          <Pressable
            key={d.label}
            style={({ pressed }) => [styles.drink, mate && d.mg === null && styles.chosen, pressed && styles.pressed, invalid && styles.off]}
            disabled={invalid}
            onPress={() => (d.mg === null ? setMate((v) => !v) : log(d.label, d.mg))}
            accessibilityRole="button"
            accessibilityLabel={d.mg === null ? 'El Tony Mate, Sorte wählen' : `${d.label}, ${d.mg} Milligramm hinzufügen`}
          >
            <View style={styles.round}>
              <Icon name={d.mg === null ? 'leaf' : iconFor(d.label)} size={22} color={COFFEE} />
            </View>
            <Text style={styles.drinkName} numberOfLines={1}>
              {d.mg === null ? d.label : d.label.split(' ')[0]}
            </Text>
            <Text style={styles.small}>{d.mg === null ? 'Mate' : `${d.mg} mg`}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {mate ? <MateChoice onPick={log} onCancel={() => setMate(false)} disabled={invalid} /> : null}
      {caffeine.error ? <Text style={styles.error}>{caffeine.error}</Text> : null}
    </>
  );
}

function Entries({ caffeine, entries }: { caffeine: Caffeine; entries: CaffeineEntry[] }) {
  const [all, setAll] = useState(false);
  const day = today();
  const shown = all ? entries.slice(0, 30) : entries.filter((e) => e.day === day);
  return (
    <>
      <View style={styles.sectionHead}>
        <Text style={styles.section}>{all ? 'Alle Einträge' : 'Heute'}</Text>
        <Pressable onPress={() => setAll((v) => !v)} accessibilityRole="button" hitSlop={12}>
          <Text style={styles.link}>{all ? 'Nur heute' : 'Alle'}</Text>
        </Pressable>
      </View>
      <Card>
        {shown.map((e) => (
          <View key={e.id} style={styles.entry}>
            <View style={styles.round}>
              <Icon name={iconFor(e.label)} size={20} color={COFFEE} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.label}>{e.label}</Text>
              <Text style={styles.small}>
                {all ? `${weekdayShort(e.day)} ${parseDay(e.day).getDate()}.${parseDay(e.day).getMonth() + 1}. · ` : ''}
                {e.time}
                {e.auto ? ' · automatisch' : ''}
              </Text>
            </View>
            <Text style={styles.amount}>{e.mg} mg</Text>
            <Pressable onPress={() => caffeine.remove(e.id)} accessibilityRole="button" accessibilityLabel={`${e.label} löschen`} hitSlop={10}>
              <Icon name="close" size={20} color={Colors.textMuted} />
            </Pressable>
          </View>
        ))}
        {!shown.length ? <Text style={styles.muted}>Noch nichts getrunken.</Text> : null}
      </Card>
    </>
  );
}

function Days({ entries }: { entries: CaffeineEntry[] }) {
  const [picked, setPicked] = useState(13);
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(parseDay(today()));
    d.setDate(d.getDate() - 13 + i);
    const key = dayKey(d);
    return { key, mg: entries.filter((e) => e.day === key).reduce((sum, e) => sum + e.mg, 0) };
  });
  const max = Math.max(100, ...days.map((d) => d.mg));
  const known = days.filter((d) => d.mg > 0);
  const selected = days[picked];

  return (
    <>
      <View style={styles.sectionHead}>
        <Text style={styles.section}>14 Tage</Text>
        <Text style={styles.muted}>
          {known.length ? `Schnitt ${Math.round(known.reduce((s, d) => s + d.mg, 0) / known.length)} mg` : ''}
        </Text>
      </View>
      <Card>
        <Text style={styles.small}>
          {weekdayShort(selected.key)} {parseDay(selected.key).getDate()}.{parseDay(selected.key).getMonth() + 1}. ·{' '}
          <Text style={styles.strong}>{selected.mg} mg</Text>
        </Text>
        <View style={styles.bars}>
          {days.map((d, i) => (
            <Pressable
              key={d.key}
              style={styles.barSlot}
              onPress={() => setPicked(i)}
              accessibilityRole="button"
              accessibilityLabel={`${weekdayShort(d.key)}, ${d.mg} Milligramm`}
            >
              <View style={styles.barArea}>
                <View
                  style={[styles.bar, { height: d.mg ? Math.max(4, (d.mg / max) * 88) : 2, backgroundColor: !d.mg ? Colors.line : i === picked ? COFFEE : '#E4C4A8' }]}
                />
              </View>
              <Text style={[styles.axis, i === picked && styles.strong]}>{weekdayShort(d.key)[0]}</Text>
            </Pressable>
          ))}
        </View>
      </Card>
    </>
  );
}

function Sleep({ late, early }: { late: SleepGroup; early: SleepGroup }) {
  const enough = late.nights >= 3 && early.nights >= 3;
  const max = Math.max(1, late.minutes ?? 0, early.minutes ?? 0);
  return (
    <>
      <Heading>Koffein und Schlaf</Heading>
      <Card>
        {enough ? (
          <>
            {(
              [
                ['Mit Koffein ab 14 Uhr', late],
                ['Ohne', early],
              ] as const
            ).map(([label, group]) => (
              <View key={label} style={styles.compare}>
                <View style={styles.between}>
                  <Text style={styles.label}>{label}</Text>
                  <Text style={styles.amount}>{duration(group.minutes!)}</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${(group.minutes! / max) * 100}%` }]} />
                </View>
              </View>
            ))}
            <Text style={styles.small}>Ein Zusammenhang, kein Beweis: Training und Wochenende spielen mit.</Text>
          </>
        ) : (
          <View style={styles.entry}>
            <View style={styles.round}>
              <Icon name="sleep" size={20} color={Colors.sleep} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.label}>Noch zu wenig Nächte</Text>
              <Text style={styles.small}>
                Spätes Koffein {Math.min(3, late.nights)}/3 · ohne {Math.min(3, early.nights)}/3
              </Text>
            </View>
          </View>
        )}
      </Card>
    </>
  );
}

function Settings({ caffeine }: { caffeine: Caffeine }) {
  const settings = caffeine.state!.settings;
  const [open, setOpen] = useState(false);
  const [wake, setWake] = useState(settings.wakeTime);
  const [mg, setMg] = useState(String(settings.coffeeMg));
  const valid = isTime(wake) && Number(mg) >= 1 && Number(mg) <= 600 && Number.isInteger(Number(mg));
  const save = (auto: boolean) =>
    caffeine.saveSettings({ wakeTime: valid ? wake : settings.wakeTime, coffeeMg: valid ? Number(mg) : settings.coffeeMg, auto });

  return (
    <Card>
      <Pressable style={styles.entry} onPress={() => setOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={styles.round}>
          <Icon name="alarm" size={20} color={COFFEE} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.label}>Morgenkaffee</Text>
          <Text style={styles.small}>
            {settings.auto ? `Mo–Fr automatisch · Aufstehen ${settings.wakeTime}` : 'Automatik aus'}
          </Text>
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={22} color={Colors.textMuted} />
      </Pressable>
      {open ? (
        <>
          <Pressable style={styles.entry} onPress={() => save(!settings.auto)} accessibilityRole="switch" accessibilityState={{ checked: settings.auto }}>
            <Text style={[styles.label, styles.flex]}>Automatisch eintragen</Text>
            <Icon name={settings.auto ? 'toggle-switch' : 'toggle-switch-off-outline'} size={40} color={settings.auto ? Colors.good : Colors.barMuted} />
          </Pressable>
          <View style={styles.entry}>
            <Text style={[styles.label, styles.flex]}>Aufstehzeit</Text>
            <TextInput style={styles.time} value={wake} onChangeText={setWake} accessibilityLabel="Aufstehzeit" />
          </View>
          <View style={styles.entry}>
            <Text style={[styles.label, styles.flex]}>Koffein pro Kaffee (mg)</Text>
            <TextInput style={styles.time} value={mg} onChangeText={setMg} keyboardType="number-pad" accessibilityLabel="Milligramm Koffein" />
          </View>
          <Button label="Speichern" variant="soft" disabled={!valid} onPress={() => save(settings.auto)} />
          <Text style={styles.small}>Eingetragen wird 5 Minuten nach der Aufstehzeit.</Text>
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm },
  row: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  title: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  muted: { color: Colors.textMuted, fontSize: 14 },
  small: { color: Colors.textMuted, fontSize: 13 },
  strong: { color: Colors.text, fontWeight: '700' },
  error: { color: Colors.accent, fontSize: 14 },
  link: { color: COFFEE, fontSize: 14, fontWeight: '600' },
  label: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  amount: { color: Colors.text, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  big: { color: Colors.text, fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'] },
  unit: { color: Colors.textMuted, fontSize: 17, fontWeight: '500' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.xs, marginTop: Spacing.sm, marginBottom: -6 },
  section: { color: Colors.text, fontSize: 19, fontWeight: '700' },
  time: { width: 76, height: 36, borderRadius: 18, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.line, textAlign: 'center', fontSize: 14, fontWeight: '600', color: Colors.text },
  bleed: { marginHorizontal: -Spacing.md },
  drinks: { gap: 10, paddingHorizontal: Spacing.md },
  drink: { width: 92, alignItems: 'center', gap: 4, paddingVertical: 14, borderRadius: Radius.md, backgroundColor: Colors.surface },
  drinkName: { color: Colors.text, fontSize: 13, fontWeight: '600', marginTop: 4 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F7EDE4', alignItems: 'center', justifyContent: 'center' },
  chosen: { backgroundColor: '#F7EDE4' },
  cancel: { width: 44, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.96 }], opacity: 0.8 },
  off: { opacity: 0.4 },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bars: { flexDirection: 'row', gap: 6 },
  barSlot: { flex: 1, alignItems: 'center', gap: 6 },
  barArea: { height: 88, justifyContent: 'flex-end', alignSelf: 'stretch', alignItems: 'center' },
  bar: { width: '100%', maxWidth: 18, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  axis: { color: Colors.textMuted, fontSize: 11 },
  compare: { gap: 6 },
  track: { height: 8, borderRadius: 4, backgroundColor: Colors.fill },
  fill: { height: 8, borderRadius: 4, backgroundColor: Colors.sleep },
});
