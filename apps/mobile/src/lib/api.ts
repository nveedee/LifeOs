import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Veröffentlichte Web-App: gleiche Domain wie die API. Sonst läuft die API neben dem Expo-Server.
const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
const API_URL =
  Platform.OS === 'web' && !__DEV__ ? '' : (process.env.EXPO_PUBLIC_API_URL ?? `http://${host}:4000`);

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

/** fetch zur eigenen API, mit Anmelde-Cookie. */
export async function api(path: string, method = 'GET', body?: object): Promise<Response> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && path !== '/api/login') onUnauthorized();
  return res;
}
