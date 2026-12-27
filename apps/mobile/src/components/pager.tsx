// Seiten nebeneinander: Gewischt und eingerastet wird vom Gerät selbst, darum fühlt es sich wie eine App an.
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent, ScrollView, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { TabBar, TABS } from '@/components/tab-bar';
import { Colors } from '@/constants/theme';
import { PageVisit, setJump } from '@/lib/pages';
import NutritionScreen from '@/screens/nutrition';
import ProgressScreen from '@/screens/progress';
import SportScreen from '@/screens/sport';
import TodayScreen from '@/screens/today';

const SCREENS = { today: TodayScreen, sport: SportScreen, nutrition: NutritionScreen, progress: ProgressScreen };
// Ein Wisch führt höchstens eine Seite weiter.
const onePage = { scrollSnapAlign: 'start', scrollSnapStop: 'always' } as ViewStyle;

export function Pager() {
  const { width } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [position] = useState(() => new Animated.Value(0)); // 0 = erste Seite, 1 = zweite, dazwischen beim Wischen
  const [index, setIndex] = useState(0);
  const [visits, setVisits] = useState(() => TABS.map(() => 0));
  const current = useRef(0);

  const show = (i: number) => {
    if (i === current.current) return;
    current.current = i;
    setIndex(i);
    setVisits((v) => v.map((n, k) => (k === i ? n + 1 : n)));
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const at = e.nativeEvent.contentOffset.x / width;
    position.setValue(at);
    // Erst wenn die Seite fast eingerastet ist, damit unterwegs nichts nachlädt.
    if (Math.abs(at - Math.round(at)) < 0.02) show(Math.round(at));
  };
  const open = (i: number) => scroll.current?.scrollTo({ x: i * width, animated: true });

  useEffect(() => setJump((name) => open(TABS.findIndex(([n]) => n === name))));
  // Nach Drehen oder Grössenänderung auf derselben Seite bleiben.
  useEffect(() => {
    scroll.current?.scrollTo({ x: current.current * width, animated: false });
  }, [width]);

  return (
    <View style={styles.root}>
      <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={onScroll}>
        {TABS.map(([name], i) => {
          const Page = SCREENS[name];
          return (
            <View key={name} style={[{ width }, onePage]}>
              <PageVisit.Provider value={visits[i]}>
                <Page />
              </PageVisit.Provider>
            </View>
          );
        })}
      </ScrollView>
      <TabBar position={position} index={index} onSelect={open} />
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: Colors.background } });
