import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Button, Segmented } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { type Estimate, estimateMeal } from '@/hooks/use-food';

/** Foto und kurze Beschreibung rein, geschätzte Werte raus. Nichts wird ohne "Eintragen" gespeichert. */
export function Plate({ onClose, onSave }: { onClose: () => void; onSave: (e: Estimate, factor: number) => Promise<boolean> }) {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [photo, setPhoto] = useState<{ uri: string; data: string } | null>(null);
  const [description, setDescription] = useState('');
  const [result, setResult] = useState<Estimate | null>(null);
  const [size, setSize] = useState<'0.75' | '1' | '1.35'>('1');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const factor = Number(size);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) requestPermission();
  }, [permission?.status]);

  const shoot = async () => {
    const shot = await camera.current?.takePictureAsync({ base64: true, quality: 0.4 });
    if (!shot) return setMessage('Kein Foto. Versuch es nochmals oder beschreib dein Essen.');
    const data = (shot.base64 ?? shot.uri).replace(/^data:[^,]*,/, '');
    setPhoto({ uri: `data:image/jpeg;base64,${data}`, data });
    setResult(null);
  };

  const estimate = async () => {
    setBusy(true);
    setMessage(null);
    try {
      setResult(await estimateMeal(description.trim(), photo?.data));
    } catch (err) {
      setMessage((err as Error).message);
    }
    setBusy(false);
  };

  return (
    <Modal animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.safe}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.head}>
              <Text style={styles.title}>Teller schätzen</Text>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Schliessen" hitSlop={12}>
                <MaterialCommunityIcons name="close" size={26} color={Colors.text} />
              </Pressable>
            </View>

            <View style={styles.picture}>
              {photo ? (
                <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              ) : permission?.granted ? (
                <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" />
              ) : null}
              <Pressable
                style={styles.shutter}
                onPress={photo ? () => (setPhoto(null), setResult(null)) : permission?.granted ? shoot : requestPermission}
                accessibilityRole="button"
              >
                <Text style={styles.shutterText}>{photo ? 'Neues Foto' : permission?.granted ? 'Foto machen' : 'Kamera erlauben'}</Text>
              </Pressable>
            </View>

            <TextInput
              style={styles.input}
              value={description}
              onChangeText={(t) => (setDescription(t), setResult(null))}
              placeholder="z. B. Poulet, viel Reis, Rahmsauce"
              placeholderTextColor={Colors.textMuted}
              multiline
              maxLength={300}
            />

            {result ? (
              <View style={styles.result}>
                <Text style={styles.name}>{result.name}</Text>
                <Text style={styles.big}>ca. {Math.round(result.kcal * factor)} kcal</Text>
                <Text style={styles.muted}>
                  {Math.round(result.protein * factor)} g Protein · {Math.round(result.carbs * factor)} g Kohlenhydrate ·{' '}
                  {Math.round(result.fat * factor)} g Fett · {Math.round(result.sugar * factor)} g Zucker
                </Text>
                <Segmented
                  options={[
                    ['0.75', 'Kleiner'],
                    ['1', 'Passt'],
                    ['1.35', 'Grösser'],
                  ]}
                  value={size}
                  onChange={setSize}
                />
              </View>
            ) : null}

            {message ? <Text style={styles.message}>{message}</Text> : null}
            <Button
              label={busy ? 'Einen Moment …' : result ? 'Eintragen' : 'Schätzen'}
              disabled={busy || (!result && !photo && !description.trim())}
              onPress={async () => {
                if (!result) return estimate();
                setBusy(true);
                if (await onSave(result, factor)) return onClose();
                setMessage('Nicht gespeichert');
                setBusy(false);
              }}
            />
            <Text style={styles.muted}>Foto und Text werden zum Schätzen an Google Gemini gesendet.</Text>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.surface },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, gap: Spacing.md },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: Colors.text, fontSize: 24, fontWeight: '700' },
  picture: { aspectRatio: 1, borderRadius: Radius.md, backgroundColor: Colors.text, overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'center' },
  shutter: { margin: 14, minHeight: 48, paddingHorizontal: 22, borderRadius: 24, backgroundColor: Colors.surface, justifyContent: 'center' },
  shutterText: { color: Colors.text, fontSize: 16, fontWeight: '700' },
  input: { minHeight: 64, borderRadius: Radius.sm, backgroundColor: Colors.fill, padding: 14, fontSize: 17, color: Colors.text },
  result: { gap: Spacing.sm },
  name: { color: Colors.text, fontSize: 18, fontWeight: '600' },
  big: { color: Colors.text, fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
  muted: { color: Colors.textMuted, fontSize: 13, lineHeight: 19 },
  message: { color: Colors.accent, fontSize: 15 },
});
