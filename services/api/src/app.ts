import express from 'express';
import type { Classify, EstimateMeal } from './nutrition/gemini';
import { type AuthOptions, createAuth } from './auth';
import { exampleDailySummary } from '@lifeos/shared';
import type { Pool } from '@lifeos/database';
import type { IntervalsService } from './intervals/service';
import { modules } from './modules';
import { createCaffeineModule } from './modules/caffeine';
import { createIntervalsModule } from './modules/intervals';
import { createNutritionModule } from './modules/nutrition';
import { createPlanModule } from './modules/plan';

export interface AppOptions {
  /** Prüft die Datenbankverbindung. Ohne Angabe wird sie nicht geprüft. */
  checkDatabase?: () => Promise<boolean>;
  /** Intervals.icu-Anbindung, falls Zugangsdaten vorhanden sind. */
  intervals?: IntervalsService;
  /** Datenbank für den Trainingsplan. */
  pool?: Pool;
  /** Einordnung per KI, falls ein Gemini-Key vorhanden ist. */
  classify?: Classify;
  /** Schätzung aus Foto und Text, falls ein Gemini-Key vorhanden ist. */
  estimate?: EstimateMeal;
  /** Passwortschutz für alle /api-Pfade. */
  auth?: AuthOptions;
  /** Geheimnis, mit dem Vercel Cron den täglichen Abgleich aufruft. */
  cronSecret?: string;
}

export function createApp({ checkDatabase, intervals, pool, auth, cronSecret, classify, estimate }: AppOptions = {}) {
  const app = express();

  // Nur die Web-Version der App auf diesem Rechner darf die API aus dem Browser lesen.
  app.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin && /^http:\/\/(localhost|127\.0\.0\.1):8081$/.test(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Access-Control-Allow-Credentials', 'true');
      res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') return void res.status(204).end();
    }
    next();
  });

  app.get('/health', async (_req, res) => {
    const database = checkDatabase ? ((await checkDatabase()) ? 'ok' : 'unavailable') : 'not_checked';
    res.json({ service: 'lifeos-api', status: 'ok', database });
  });

  app.get('/api/cron/sync', async (req, res) => {
    if (!cronSecret || req.get('authorization') !== `Bearer ${cronSecret}`) {
      return void res.status(401).json({ error: 'Nicht erlaubt' });
    }
    res.json((await intervals?.sync(30)) ?? {});
  });

  if (auth) app.use('/api', createAuth(auth));

  // Beispielwerte, bis Nutrition und Garmin echte Daten liefern.
  app.get('/api/dashboard/today', (_req, res) => {
    res.json({ ...exampleDailySummary, example: true });
  });

  for (const module of [...modules, createIntervalsModule(intervals), createPlanModule(pool), createCaffeineModule(pool), createNutritionModule(pool, classify, undefined, undefined, estimate)]) {
    app.use(`/api/${module.name}`, module.router);
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not Found' });
  });

  return app;
}
