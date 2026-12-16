// Einstieg für die Vercel-Funktion (wird beim Build nach build/api.cjs gebündelt).
import { buildFromEnv } from './context';

// Vercel läuft in UTC; "heute" soll Schweizer Zeit sein.
process.env.TZ = 'Europe/Zurich';

export default buildFromEnv().app;
