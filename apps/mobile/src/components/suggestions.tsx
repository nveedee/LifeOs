import type { Suggestion } from '@lifeos/shared';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Icon } from '@/components/ui';
import { Colors } from '@/constants/theme';

/** Bis zu drei Vorschläge; ein Tipp trägt alles davon ein. */
export function Suggestions({ list, onPick }: { list: Suggestion[]; onPick: (s: Suggestion) => void }) {
  return (
    <Card style={styles.card}>
      {list.length ? (
        list.map((s) => {
          const name = s.items.map((i) => i.label).join(' + ');
          return (
            <Pressable key={name} style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => onPick(s)} accessibilityRole="button" accessibilityLabel={`${name} eintragen`}>
              <View style={styles.text}>
                <Text style={styles.name}>{name}</Text>
                <Text style={styles.muted}>
                  {s.protein} g Protein · {s.kcal} kcal
                </Text>
              </View>
              <Icon name="plus-circle" size={28} color={Colors.accent} />
            </Pressable>
          );
        })
      ) : (
        <Text style={styles.muted}>Dein Kalorienziel ist für heute erreicht. Bei Hunger passt etwas Gemüse.</Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  pressed: { opacity: 0.5 },
  text: { flex: 1, gap: 2 },
  name: { color: Colors.text, fontSize: 16, fontWeight: '600' },
  muted: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
});
