import { Router } from 'express';
import type { IntervalsService } from '../intervals/service';
import type { ApiModule } from './placeholder';

/** Ohne Service (keine Zugangsdaten in .env) antworten die Daten-Endpoints mit 503. */
export function createIntervalsModule(service?: IntervalsService): ApiModule {
  const router = Router();

  router.get('/status', (_req, res) => {
    res.json({ module: 'intervals', status: service ? 'configured' : 'not_configured' });
  });

  router.use((_req, res, next) => {
    if (service) return next();
    res.status(503).json({ error: 'INTERVALS_ATHLETE_ID und INTERVALS_API_KEY fehlen in .env' });
  });

  router.get('/today', async (_req, res) => {
    res.json(await service!.overview());
  });

  router.get('/activities', async (_req, res) => {
    res.json(await service!.activities());
  });

  router.get('/activities/:id', async (req, res) => {
    const activity = await service!.activity(req.params.id);
    if (!activity) return void res.status(404).json({ error: 'Nicht gefunden' });
    res.json(activity);
  });

  router.get('/history', async (req, res) => {
    const days = Math.min(Math.max(Math.trunc(Number(req.query.days)) || 14, 1), 365);
    res.json(await service!.history(days));
  });

  router.post('/sync', async (req, res) => {
    const days = Math.min(Math.max(Math.trunc(Number(req.query.days)) || 30, 1), 3650);
    try {
      res.json(await service!.sync(days));
    } catch (err) {
      console.error('Intervals-Sync fehlgeschlagen:', err);
      res.status(502).json({ error: 'Sync fehlgeschlagen' });
    }
  });

  return { name: 'intervals', router };
}
