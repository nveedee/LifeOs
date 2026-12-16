# Architektur

Stand: Phase 1 (Foundation).

## Überblick

```text
┌──────────────┐   HTTP    ┌──────────────────────────────┐   SQL   ┌────────────┐
│ apps/mobile  │ ────────▶ │ services/api (Express)       │ ──────▶ │ PostgreSQL │
│ Expo / iOS   │           │ nutrition · garmin · training │         └────────────┘
└──────┬───────┘           │ analytics · coaching          │
       │                   └──────────────┬───────────────┘
       └────────── packages/shared ───────┘   (Typen, Beispieldaten)
```

In Phase 1 zeigt die App Beispieldaten aus `packages/shared`. Die Anbindung an die API folgt mit dem Dashboard mit echten Daten.

## Entscheidungen

- **Ein Backend mit Modulen statt mehrerer Services.** Das Projekt wird allein entwickelt; mehrere laufende Services würden nur Aufwand erzeugen. Jedes Modul (`services/api/src/modules/`) ist getrennt und kann später ausgelagert werden.
- **Garmin als eigenes Modul.** Die App muss auch funktionieren, wenn Garmin nicht synchronisiert. Geplante Wege: FIT/CSV-Import, Apple HealthKit, später eine direkte Anbindung. Inoffizielle Garmin-Zugänge können jederzeit brechen und werden nicht vorausgesetzt.
- **Einzelnutzer-Schema.** Keine Benutzertabelle; Authentifizierung kommt erst, wenn die API öffentlich erreichbar wird.
- **SQL-Migrationen statt ORM.** Einfache nummerierte Dateien, ausgeführt von `packages/database/src/migrate.ts`.
- **Gemeinsames Paket `shared`.** App und API teilen Typen, damit sie nicht auseinanderlaufen.
- **Native Tabs (Expo Router).** Die Tab-Leiste ist nativ und nutzt SF Symbols auf iOS.

## Datenmodell (Phase 1)

| Tabelle                | Zweck                                           |
|------------------------|-------------------------------------------------|
| `foods`                | Eigene Lebensmittel-Datenbank (Nährwerte)       |
| `food_entries`         | Gegessene Mengen mit Zeitpunkt und Mahlzeit     |
| `weight_entries`       | Gewicht und Körperfett                          |
| `garmin_daily_metrics` | Tageswerte aus Garmin (Schritte, HRV, Schlaf …) |

Training (Übungen, Sätze) folgt in einer späteren Migration.

## Offen

- API-Anbindung der App, Offline-Speicher (SQLite)
- Authentifizierung und Hosting (Supabase oder eigenes Hosting)
- Charts, Design-System ausbauen
