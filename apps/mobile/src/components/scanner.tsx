import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { Food } from '@lifeos/shared';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { findProduct } from '@/hooks/use-food';

interface Props {
  onFood: (food: Food) => void;
  onManual: (barcode: string) => void;
  onClose: () => void;
}

/** Vollbild-Kamera mit Zielrahmen. Die Nummer lässt sich auch eintippen. */
export function Scanner({ onFood, onManual, onClose }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [typing, setTyping] = useState(false);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('Barcode in den Rahmen halten');
  const [missing, setMissing] = useState('');
  const busy = useRef(false); // Die Kamera meldet denselben Code viele Male.
  // Beim Öffnen direkt nach der Kamera fragen.
  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) requestPermission();
  }, [permission?.status]);

  async function search(barcode: string) {
    if (busy.current) return;
    busy.current = true;
    setMessage('Suche …');
    setMissing('');
    try {
      const food = await findProduct(barcode);
      if (food) return onFood(food);
      setMissing(barcode);
      setMessage('Unbekanntes Produkt');
    } catch {
      setMessage('Suche fehlgeschlagen. Prüfe die Verbindung.');
    }
    setTimeout(() => (busy.current = false), 2500);
  }

  return (
    <View style={styles.screen}>
      {permission?.granted ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={({ data }) => search(data)}
        />
      ) : null}

      <SafeAreaView style={styles.overlay}>
        <View style={styles.top}>
          <Pressable style={styles.round} onPress={onClose} accessibilityRole="button" accessibilityLabel="Schliessen">
            <MaterialCommunityIcons name="close" size={24} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.middle}>
          {permission?.granted ? (
            <View style={styles.frame}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
            </View>
          ) : (
            <Pressable style={styles.allow} onPress={requestPermission} accessibilityRole="button">
              <Text style={styles.allowText}>Kamera erlauben</Text>
            </Pressable>
          )}
          <Text style={styles.message}>{message}</Text>
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.bottom}>
          {typing ? (
            <View style={styles.inline}>
              <TextInput
                style={styles.input}
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                placeholder="Barcode-Nummer"
                placeholderTextColor={Colors.textMuted}
                autoFocus
              />
              <Pressable
                style={[styles.search, !/^\d{6,14}$/.test(code) && styles.off]}
                disabled={!/^\d{6,14}$/.test(code)}
                accessibilityRole="button"
                onPress={() => {
                  busy.current = false;
                  search(code);
                }}
              >
                <Text style={styles.allowText}>Suchen</Text>
              </Pressable>
            </View>
          ) : null}
          <View style={styles.inline}>
            <Pressable style={styles.pill} onPress={() => setTyping((t) => !t)} accessibilityRole="button">
              <Text style={styles.pillText}>Nummer eingeben</Text>
            </Pressable>
            <Pressable style={styles.pill} onPress={() => onManual(missing)} accessibilityRole="button">
              <Text style={styles.pillText}>Werte selbst eingeben</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const CORNER = 34;
const LINE = 4;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  overlay: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', padding: Spacing.md },
  top: { flexDirection: 'row' },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
  frame: { width: '85%', aspectRatio: 1.6 },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: '#FFFFFF' },
  topLeft: { top: 0, left: 0, borderTopWidth: LINE, borderLeftWidth: LINE, borderTopLeftRadius: Radius.md },
  topRight: { top: 0, right: 0, borderTopWidth: LINE, borderRightWidth: LINE, borderTopRightRadius: Radius.md },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: LINE, borderLeftWidth: LINE, borderBottomLeftRadius: Radius.md },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: LINE, borderRightWidth: LINE, borderBottomRightRadius: Radius.md },
  message: {
    color: '#FFFFFF',
    fontSize: 15,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  allow: {
    height: 48,
    paddingHorizontal: 20,
    borderRadius: Radius.sm,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
  },
  allowText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  bottom: { gap: Spacing.sm },
  inline: { flexDirection: 'row', gap: Spacing.sm },
  input: {
    flex: 1,
    minWidth: 0,
    height: 48,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    fontSize: 17,
    color: Colors.text,
  },
  search: {
    height: 48,
    paddingHorizontal: 18,
    borderRadius: Radius.sm,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
  },
  off: { opacity: 0.4 },
  pill: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(40,40,44,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});
