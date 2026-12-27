import { type ComponentRef, type ReactNode, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PullIndicator, usePullToRefresh } from '@/components/pull-to-refresh';
import { useTabSpace } from '@/components/tab-bar';
import { Colors, Spacing } from '@/constants/theme';

interface ScreenProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Bleibt unten über der Tab-Leiste stehen, z. B. der Pausentimer. */
  footer?: ReactNode;
}

export function Screen({ title, subtitle, children, footer }: ScreenProps) {
  const tabSpace = useTabSpace();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const refresh = usePullToRefresh(scroll);
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.body}>
        <PullIndicator {...refresh} />
        <ScrollView
          ref={scroll}
          contentContainerStyle={[styles.content, { paddingBottom: footer ? Spacing.md : tabSpace }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
          </View>
          {children}
        </ScrollView>
      </View>
      {footer ? <View style={[styles.footer, { paddingBottom: tabSpace }]}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  body: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },
  footer: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: Spacing.md },
  header: { gap: 2, paddingHorizontal: Spacing.xs },
  subtitle: { color: Colors.textMuted, fontSize: 15 },
  title: { color: Colors.text, fontSize: 32, fontWeight: '800', letterSpacing: -0.6 },
});
