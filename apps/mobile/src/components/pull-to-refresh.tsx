// Runterziehen zum Aktualisieren. Der Browser-Effekt ist abgeschaltet (public/index.html), darum eine eigene Anzeige.
import { type ComponentRef, type RefObject, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, type ScrollView, StyleSheet, View } from 'react-native';
import { Icon, shadow } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { refreshAll } from '@/lib/refresh';

const TRIGGER = 64; // ab so viel sichtbarem Weg wird geladen
const MAX = 96;

/** `pull` = wie weit die Anzeige gerade gezogen ist; 0 = unsichtbar. */
export function usePullToRefresh(scroll: RefObject<ComponentRef<typeof ScrollView> | null>) {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = scroll.current?.getScrollableNode() as unknown as HTMLElement | undefined;
    if (!node) return;
    let start: { x: number; y: number } | null = null;
    let distance = 0;
    let loading = false;

    const down = (e: TouchEvent) => {
      // Nur ganz oben und mit einem Finger.
      start = !loading && node.scrollTop <= 0 && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
      distance = 0;
    };
    const move = (e: TouchEvent) => {
      if (!start) return;
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      // Seitlich wischen (z. B. die Essens-Knöpfe) oder nach oben scrollen bleibt unberührt.
      if (distance === 0 && (dy <= 0 || Math.abs(dx) > dy)) {
        start = null;
        return;
      }
      if (e.cancelable) e.preventDefault();
      distance = Math.min(MAX, Math.max(0, dy * 0.45)); // mit Widerstand, wie in Apps
      setPull(distance);
    };
    const up = async () => {
      if (!start) return;
      start = null;
      if (distance < TRIGGER) return setPull(0);
      loading = true;
      setBusy(true);
      setPull(TRIGGER);
      // Kurz stehen lassen, damit man sieht, dass etwas passiert ist.
      await Promise.all([refreshAll(), new Promise((done) => setTimeout(done, 600))]);
      loading = false;
      setBusy(false);
      setPull(0);
    };

    node.addEventListener('touchstart', down, { passive: true });
    node.addEventListener('touchmove', move, { passive: false });
    node.addEventListener('touchend', up);
    node.addEventListener('touchcancel', up);
    return () => {
      node.removeEventListener('touchstart', down);
      node.removeEventListener('touchmove', move);
      node.removeEventListener('touchend', up);
      node.removeEventListener('touchcancel', up);
    };
  }, [scroll]);

  return { pull, busy };
}

export function PullIndicator({ pull, busy }: { pull: number; busy: boolean }) {
  if (!pull) return null;
  const progress = Math.min(1, pull / TRIGGER);
  return (
    <View style={styles.wrap} pointerEvents="none">
      <View style={[styles.bubble, shadow, { opacity: progress, transform: [{ translateY: pull - 40 }, { scale: 0.6 + 0.4 * progress }] }]}>
        {busy ? (
          <ActivityIndicator color={Colors.accent} />
        ) : (
          <View style={{ transform: [{ rotate: `${progress * 270}deg` }] }}>
            <Icon name="refresh" size={24} color={progress === 1 ? Colors.accent : Colors.textMuted} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', zIndex: 10 },
  bubble: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
});
