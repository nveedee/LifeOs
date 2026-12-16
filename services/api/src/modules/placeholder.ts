import { Router } from 'express';

export interface ApiModule {
  name: string;
  router: Router;
}

/** Platzhalter-Modul: antwortet nur mit seinem Namen, bis die Funktion gebaut wird. */
export function createPlaceholderModule(name: string): ApiModule {
  const router = Router();
  router.get('/status', (_req, res) => {
    res.json({ module: name, status: 'not_implemented' });
  });
  return { name, router };
}
