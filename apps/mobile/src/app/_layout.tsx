import { DefaultTheme, ThemeProvider } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import { LoginGate } from '@/components/login-gate';
import { Icon, type IconName } from '@/components/ui';
import { Colors } from '@/constants/theme';

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: Colors.background, card: Colors.surface, primary: Colors.accent },
};

const TABS: [string, string, IconName, IconName][] = [
  ['index', 'Heute', 'home', 'home-outline'],
  ['plan', 'Training', 'dumbbell', 'dumbbell'],
  ['nutrition', 'Essen', 'food-apple', 'food-apple-outline'],
  ['progress', 'Verlauf', 'chart-box', 'chart-box-outline'],
];

export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="dark" />
      <LoginGate>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: Colors.accent,
            tabBarInactiveTintColor: Colors.textMuted,
            tabBarStyle: { backgroundColor: Colors.surface, borderTopColor: Colors.line },
            tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
          }}
        >
          {TABS.map(([name, title, active, inactive]) => (
            <Tabs.Screen
              key={name}
              name={name}
              options={{
                title,
                tabBarIcon: ({ color, focused }) => <Icon name={focused ? active : inactive} size={26} color={color as string} />,
              }}
            />
          ))}
        </Tabs>
      </LoginGate>
    </ThemeProvider>
  );
}
