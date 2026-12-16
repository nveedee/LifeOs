# LIFEOS auf lifeos.nveedee.ch

App und API laufen bei Vercel, die Datenbank bei Neon. Ohne Passwort liefert die API keine Daten.

## Einmalig einrichten

1. **Anmelden und Projekt anlegen** (im Projektordner):
   ```powershell
   npx vercel login
   npx vercel link
   ```
   Neues Projekt `lifeos`, Verzeichnis `./`.
2. **Datenbank:** vercel.com → Projekt → Storage → Neon (Free) anlegen, Region Frankfurt. `DATABASE_URL` wird automatisch gesetzt.
3. **Variablen:** Projekt → Settings → Environment Variables (nur Production):

   | Name | Wert |
   | --- | --- |
   | `APP_PASSWORD` | dein Passwort, mindestens 12 Zeichen, sonst nirgends benutzt |
   | `CRON_SECRET` | lange Zufallszeichen |
   | `INTERVALS_ATHLETE_ID` | wie in deiner `.env` |
   | `INTERVALS_API_KEY` | wie in deiner `.env` |

4. **Veröffentlichen:** `npx vercel --prod`
5. **Daten übernehmen**, bevor du dich anmeldest: `powershell -ExecutionPolicy Bypass -File scripts\copy-to-cloud.ps1`
6. **Domain:** Projekt → Settings → Domains → `lifeos.nveedee.ch`. Liegt das DNS von nveedee.ch nicht bei Vercel, den angezeigten CNAME beim Domain-Anbieter eintragen.
7. **iPhone:** in Safari öffnen, anmelden, Teilen → „Zum Home-Bildschirm“.

## Später

- Neue Version: `npx vercel --prod`
- Passwort ändern: Variable ändern und neu veröffentlichen. Alle Geräte werden abgemeldet.
- Die lokale und die Cloud-Datenbank sind getrennt. Nach dem Umzug gilt die Cloud.
