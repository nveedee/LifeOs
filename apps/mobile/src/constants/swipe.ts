import type { ViewStyle } from 'react-native';

/** Für waagrechte Reihen: am Ende der Reihe nicht zur nächsten Seite weiterwischen. */
export const keepSwipe = { overscrollBehaviorX: 'contain' } as ViewStyle;
