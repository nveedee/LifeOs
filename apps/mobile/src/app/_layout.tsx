import { DefaultTheme, ThemeProvider } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import { LoginGate } from '@/components/login-gate';
import { TabBar, TABS } from '@/components/tab-bar';
import { Colors } from '@/constants/theme';

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: Colors.background, card: Colors.surface, primary: Colors.accent },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="dark" />
      <LoginGate>
        <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
          {TABS.map(([name, title]) => (
            <Tabs.Screen key={name} name={name} options={{ title }} />
          ))}
        </Tabs>
      </LoginGate>
    </ThemeProvider>
  );
}
