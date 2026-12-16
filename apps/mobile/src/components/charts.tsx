import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Colors } from '@/constants/theme';

/** Fortschrittsring; `children` steht in der Mitte. */
export function Ring({ value, color, size, width = 10, children }: { value: number; color: string; size: number; width?: number; children?: ReactNode }) {
  const r = (size - width) / 2;
  const length = 2 * Math.PI * r;
  const part = Math.min(1, Math.max(0, value));
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={styles.turn}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={`${color}1F`} strokeWidth={width} fill="none" />
        {part > 0 ? (
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={`${length * part} ${length}`} fill="none" />
        ) : null}
      </Svg>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

/** Kleine Verlaufslinie; fehlende Tage werden übersprungen, der neueste Wert bekommt einen Punkt. */
export function Sparkline({ values, color = Colors.text, height = 40 }: { values: (number | null)[]; color?: string; height?: number }) {
  const [width, setWidth] = useState(0);
  const known = values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => p.v !== null);
  const min = Math.min(...known.map((p) => p.v));
  const span = Math.max(...known.map((p) => p.v)) - min || 1;
  const x = (i: number) => 4 + (i / Math.max(1, values.length - 1)) * (width - 8);
  const y = (v: number) => 4 + (1 - (v - min) / span) * (height - 8);
  const last = known.at(-1);

  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width && last ? (
        <Svg width={width} height={height}>
          <Path
            d={known.map((p, n) => `${n ? 'L' : 'M'}${x(p.i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ')}
            stroke={color}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx={x(last.i)} cy={y(last.v)} r={3.5} fill={color} />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  turn: { transform: [{ rotate: '-90deg' }] },
  center: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
});
