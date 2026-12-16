import { buildFromEnv } from './context';

const port = Number(process.env.PORT) || 4000;
const { app, intervals } = buildFromEnv();

const server = app.listen(port, () => {
  console.log(`lifeos-api läuft auf Port ${port}`);
});

server.on('error', (err: NodeJS.ErrnoException) => {
  console.error(
    err.code === 'EADDRINUSE' ? `Port ${port} ist bereits belegt (anderen Port mit PORT=... setzen)` : err,
  );
  process.exit(1);
});

// Beim Start und danach stündlich die letzten 30 Tage abgleichen.
if (intervals) {
  const sync = () =>
    intervals.sync(30).then(
      (r) =>
        console.log(
          `Intervals.icu: ${r.wellnessDays} Tage, ${r.activities} Aktivitäten (${r.skippedActivities} übersprungen)`,
        ),
      (err: Error) => console.error('Intervals-Sync fehlgeschlagen:', err.message),
    );
  server.once('listening', sync);
  setInterval(sync, 60 * 60 * 1000);
}
