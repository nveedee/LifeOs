# LIFEOS – Your Personal Performance System

Persönliche App, die Garmin-Daten, Ernährung, Training und Körperentwicklung an einem Ort zusammenführt und tägliche Entscheidungen unterstützt.

**Stand: Phase 1 – Foundation.** Das Gerüst läuft: Expo-App mit Navigation und Dashboard-Konzeptansicht, Backend mit Modulen, PostgreSQL-Schema. Schlaf, Schritte, Erholungswerte und Aktivitäten kommen aus Intervals.icu; Score, Kalorien, Protein und Coach sind noch **Beispieldaten**.

## Entscheidungen

- **Plattform:** iPhone zuerst (Expo/React Native, später Android möglich)
- **Design:** Hell, ruhig, Systemschrift, Rot als einzige Akzentfarbe
- **Umfang:** zuerst Dashboard, Nutrition und Garmin
- **Architektur:** ein Backend mit getrennten Modulen statt mehrerer Services (Einzelentwickler)

## Tech-Stack

| Bereich    | Technologie                          |
|------------|--------------------------------------|
| Mobile App | Expo (SDK 58), React Native, TypeScript, Expo Router |
| Backend    | Node.js, Express 5, TypeScript       |
| Datenbank  | PostgreSQL (lokal per Docker), SQL-Migrationen |
| Monorepo   | npm Workspaces                       |
| CI         | GitHub Actions                       |

NativeWind, Victory Native, SQLite und EAS Build sind für spätere Phasen vorgesehen und werden erst hinzugefügt, wenn sie gebraucht werden.

## Verzeichnisstruktur

```text
lifeos/
├── apps/
│   └── mobile/              # Expo-App (Home, Nutrition, Training, Profil)
├── services/
│   └── api/                 # Express-Backend, Module in src/modules/
├── packages/
│   ├── shared/              # gemeinsame Typen und Beispieldaten
│   └── database/            # SQL-Migrationen und Migrationsskript
├── docs/architecture.md
├── scripts/check-env.js
├── .github/workflows/ci.yml
├── docker-compose.yml       # lokale PostgreSQL-Datenbank
└── .env.example
```

## Voraussetzungen

- Node.js 22.9 oder neuer
- Docker mit Docker Compose (für die lokale Datenbank)
- iPhone mit der App **Expo Go** (zum Testen), alternativ iOS-Simulator (macOS)

## Installation

```bash
npm install
npm run setup          # prüft Node.js und Docker
cp .env.example .env   # Windows PowerShell: Copy-Item .env.example .env
```

## Starten

```bash
npm run db:up          # PostgreSQL starten
npm run db:migrate     # Schema anlegen
npm run dev:api        # API auf http://localhost:4000
npm run dev:mobile     # Expo starten, QR-Code mit Expo Go scannen
```

Prüfen:

```bash
curl http://localhost:4000/health
curl http://localhost:4000/api/dashboard/today
```

Die App läuft auch ohne API und Datenbank, weil das Dashboard in Phase 1 die Beispieldaten aus `packages/shared` anzeigt.

## Intervals.icu

`INTERVALS_ATHLETE_ID` und `INTERVALS_API_KEY` in `.env` eintragen (Intervals.icu: Settings > Developer Settings). Die API gleicht beim Start und danach stündlich die letzten 30 Tage ab.

- `POST /api/intervals/sync?days=3650`: alles importieren (Wellness, Gewicht, Aktivitäten mit Runden und Verläufen, geplante Trainings, Profil, Sporteinstellungen)
- `GET /api/intervals/activities`: alle Aktivitäten
- Web-Version der App: `npm run dev:mobile`, dann Taste `w` (http://localhost:8081)
- `GET /api/intervals/today`: letzte Werte und Aktivitäten

Die App erreicht die API unter der IP des Expo-Rechners auf Port 4000 (anders: `EXPO_PUBLIC_API_URL`). Die API hat noch keine Anmeldung, also nur im eigenen Netz laufen lassen.

## Barcode-Scanner

Der Tab Ernährung scannt Barcodes mit der Kamera. Die Nährwerte kommen von [Open Food Facts](https://world.openfoodfacts.org) (ODbL) und werden lokal gespeichert. Unbekannte Produkte lassen sich von Hand anlegen.

## Tests

```bash
npm run typecheck      # TypeScript in App, API und Paketen
npm test               # API-Tests
```

## Datenbank

`docker compose down` stoppt die Datenbank, `docker compose down -v` löscht zusätzlich die Daten. Neue Migrationen kommen als nummerierte SQL-Datei nach `packages/database/migrations/` (z. B. `002_training.sql`). `npm run db:migrate` wendet nur neue Dateien an.

## Pipeline (GitHub Actions)

Datei: `.github/workflows/ci.yml`, läuft bei jedem Push und Pull Request.

| Job          | Schritte                                                      |
|--------------|---------------------------------------------------------------|
| `check`      | `npm ci`, `npm run typecheck`, `npm test`                     |
| `migrations` | Postgres als Service starten, Migration zweimal ausführen     |

## Roadmap

1. **Foundation:** Repository, App, Backend, Datenbank, Navigation, Design-System (erledigt)
2. **Dashboard:** Tagesübersicht mit echten Daten
3. **Nutrition:** Lebensmittel-Datenbank, Mahlzeiten, Barcode-Scanner
4. **Garmin:** Import über FIT/CSV und HealthKit, später direkte Anbindung
5. **Training und Body Recomposition:** Trainingslogs, Trends, dynamische Ziele
6. **Intelligence:** Coach, Wochenberichte, Zusammenhänge

Garmin-Kalorien sind Schätzwerte. Die App soll den Kalorienbedarf später zusätzlich anhand von Gewicht und Ernährung kalibrieren.

## Hinweise

- Zugangsdaten und Garmin-Schlüssel gehören nie ins Repository, sondern in `.env` (steht in `.gitignore`).
- Die `bundleIdentifier` in `apps/mobile/app.json` (`dev.nveedee.lifeos`) ist ein Platzhalter und vor dem ersten EAS-Build anzupassen.
