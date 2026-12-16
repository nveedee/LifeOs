// Zugriff auf die Intervals.icu-API (https://intervals.icu/api/v1).

export interface IntervalsConfig {
  athleteId: string;
  apiKey: string;
}

export interface WellnessRecord {
  id: string; // Datum YYYY-MM-DD
  steps?: number | null;
  restingHR?: number | null;
  hrv?: number | null;
  sleepSecs?: number | null;
  sleepScore?: number | null;
  ctl?: number | null;
  atl?: number | null;
  vo2max?: number | null;
  sleepQuality?: number | null;
  floorsClimbed?: number | null;
  weight?: number | null;
  bodyFat?: number | null;
}

export interface ActivityRecord {
  id: string;
  start_date_local?: string;
  type?: string | null;
  name?: string | null;
  moving_time?: number | null;
  distance?: number | null;
  calories?: number | null;
  icu_training_load?: number | null;
  average_heartrate?: number | null;
}

export interface EventRecord {
  id: number | string;
  start_date_local: string;
  category?: string | null;
  type?: string | null;
  name?: string | null;
}

export function configFromEnv(env = process.env): IntervalsConfig | undefined {
  const athleteId = env.INTERVALS_ATHLETE_ID?.trim();
  const apiKey = env.INTERVALS_API_KEY?.trim();
  return athleteId && apiKey ? { athleteId, apiKey } : undefined;
}

export function createClient({ athleteId, apiKey }: IntervalsConfig, fetchFn: typeof fetch = fetch) {
  const auth = `Basic ${Buffer.from(`API_KEY:${apiKey}`).toString('base64')}`;

  const athlete = `athlete/${encodeURIComponent(athleteId)}`;

  async function get<T>(path: string): Promise<T> {
    const url = `https://intervals.icu/api/v1/${path}`;
    const res = await fetchFn(url, { headers: { Authorization: auth }, signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`Intervals.icu antwortet mit ${res.status} (${path.split('?')[0]})`);
    return (await res.json()) as T;
  }

  const range = (oldest: string, newest: string) => `oldest=${oldest}&newest=${newest}`;

  return {
    wellness: (oldest: string, newest: string) => get<WellnessRecord[]>(`${athlete}/wellness?${range(oldest, newest)}`),
    activities: (oldest: string, newest: string) =>
      get<ActivityRecord[]>(`${athlete}/activities?${range(oldest, newest)}`),
    events: (oldest: string, newest: string) => get<EventRecord[]>(`${athlete}/events?${range(oldest, newest)}`),
    profile: () => get<unknown>(athlete),
    sportSettings: () => get<unknown>(`${athlete}/sport-settings`),
    activityDetails: (id: string) =>
      get<{ icu_intervals?: unknown }>(`activity/${encodeURIComponent(id)}?intervals=true`),
    streams: (id: string) => get<unknown>(`activity/${encodeURIComponent(id)}/streams.json`),
  };
}
