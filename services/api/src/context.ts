// Baut die App aus Umgebungsvariablen; gemeinsam für den lokalen Server und Vercel.
import { createPool } from '@lifeos/database';
import { createApp } from './app';
import { configFromEnv, createClient } from './intervals/client';
import { createIntervalsService } from './intervals/service';
import { createClassifier, createEstimator } from './nutrition/gemini';

export function buildFromEnv(env = process.env) {
  const password = env.APP_PASSWORD;
  // Im Internet nie ohne Passwort starten.
  if (env.VERCEL && (!password || password.length < 12)) {
    throw new Error('APP_PASSWORD fehlt oder hat weniger als 12 Zeichen');
  }
  const pool = createPool();
  const config = configFromEnv(env);
  const intervals = config && createIntervalsService(pool, createClient(config));
  const app = createApp({
    intervals,
    pool,
    classify: env.GEMINI_API_KEY ? createClassifier(env.GEMINI_API_KEY, env.GEMINI_MODEL || undefined) : undefined,
    estimate: env.GEMINI_API_KEY ? createEstimator(env.GEMINI_API_KEY, env.GEMINI_MODEL || undefined) : undefined,
    auth: password ? { password, pool } : undefined,
    cronSecret: env.CRON_SECRET,
    checkDatabase: () =>
      pool.query('SELECT 1').then(
        () => true,
        () => false,
      ),
  });
  return { app, intervals };
}
