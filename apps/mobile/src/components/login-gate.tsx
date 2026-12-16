import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Bubble } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { api, setUnauthorizedHandler } from '@/lib/api';

type State = 'checking' | 'in' | 'out' | 'offline';

/** Zeigt die App erst nach der Anmeldung. Ohne APP_PASSWORD (lokal) ist sie direkt offen. */
export function LoginGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>('checking');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const check = useCallback(async () => {
    try {
      const res = await api('/api/session');
      // 404 = API ohne Passwortschutz.
      if (res.status === 404) return setState('in');
      if (!res.ok) throw new Error();
      setState((await res.json()).authenticated ? 'in' : 'out');
    } catch {
      setState('offline');
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setState('out'));
    check();
  }, [check]);

  // Beim Öffnen die letzten Tage aus Intervals.icu holen.
  useEffect(() => {
    if (state === 'in') api('/api/intervals/sync?days=7', 'POST').catch(() => {});
  }, [state]);

  async function login() {
    setMessage(null);
    try {
      const res = await api('/api/login', 'POST', { password });
      if (res.ok) {
        setPassword('');
        return check();
      }
      setMessage(res.status === 429 ? 'Zu viele Versuche. Warte 15 Minuten.' : 'Falsches Passwort');
    } catch {
      setMessage('Keine Verbindung');
    }
  }

  if (state === 'in') return children;

  return (
    <View style={styles.screen}>
      <View style={styles.box}>
        <Bubble icon="heart-pulse" color={Colors.accent} size={72} />
        <Text style={styles.title}>LIFEOS</Text>
        {state === 'out' ? (
          <>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={login}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="current-password"
              placeholder="Passwort"
              placeholderTextColor={Colors.textMuted}
            />
            <Pressable style={styles.button} onPress={login} accessibilityRole="button">
              <Text style={styles.buttonText}>Anmelden</Text>
            </Pressable>
          </>
        ) : (
          <Text style={styles.message}>{state === 'offline' ? 'Keine Verbindung zur API' : 'Lädt …'}</Text>
        )}
        {message ? <Text style={styles.message}>{message}</Text> : null}
        {state === 'offline' ? (
          <Pressable onPress={check} accessibilityRole="button">
            <Text style={styles.link}>Nochmal versuchen</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background, justifyContent: 'center', padding: Spacing.lg },
  box: { width: '100%', maxWidth: 360, alignSelf: 'center', gap: Spacing.md },
  title: { color: Colors.text, fontSize: 34, fontWeight: '800', letterSpacing: -0.6 },
  input: {
    height: 50,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    fontSize: 17,
    color: Colors.text,
  },
  button: { height: 52, borderRadius: 26, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: Colors.surface, fontSize: 16, fontWeight: '600' },
  message: { color: Colors.textMuted, fontSize: 15 },
  link: { color: Colors.accent, fontSize: 15 },
});
