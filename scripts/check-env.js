'use strict';

// Prüft die lokalen Voraussetzungen.
const { spawnSync } = require('node:child_process');

const major = Number(process.versions.node.split('.')[0]);
if (major < 22) {
  console.error(`Node.js 22 oder neuer erforderlich (gefunden: ${process.versions.node})`);
  process.exit(1);
}
console.log(`Node.js ${process.versions.node}: OK`);

const docker = spawnSync('docker', ['compose', 'version'], { encoding: 'utf8', shell: process.platform === 'win32' });
console.log(docker.status === 0 ? `Docker Compose: OK (${docker.stdout.trim()})` : 'Docker Compose: nicht gefunden (für die lokale Datenbank nötig)');
