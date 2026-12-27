import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';

/** Fenster von unten mit Titel und Schliessen-Knopf. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.safe}>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.head}>
              <Text style={styles.title}>{title}</Text>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Schliessen" hitSlop={12}>
                <Icon name="close" size={26} color={Colors.text} />
              </Pressable>
            </View>
            {children}
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

/** Zeile „Bezeichnung … Wert“. */
export function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, gap: Spacing.md, width: '100%', maxWidth: 640, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  title: { flex: 1, color: Colors.text, fontSize: 22, fontWeight: '800' },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
  label: { flexShrink: 1, color: Colors.textMuted, fontSize: 15 },
  value: { color: Colors.text, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'], textAlign: 'right' },
});
