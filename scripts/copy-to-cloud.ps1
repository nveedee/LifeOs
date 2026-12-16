# Kopiert die Daten der lokalen Datenbank in die neue (leere) Cloud-Datenbank.
# Direkt nach dem ersten Deploy ausführen, bevor du dich in der App anmeldest.
# Die Verbindungsadresse ist geheim: nur hier eingeben, nirgends speichern.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

$env:TARGET_URL = Read-Host 'Verbindungsadresse der Neon-Datenbank (postgresql://...)'
try {
    # Alles läuft im Container, damit Umlaute nicht durch die PowerShell-Pipeline verändert werden.
    docker compose exec -T -e TARGET_URL db sh -c 'set -e; pg_dump -U lifeos --data-only --exclude-table=schema_migrations --exclude-table=login_failures lifeos > /tmp/data.sql; psql \"$TARGET_URL\" -v ON_ERROR_STOP=1 --single-transaction -q -f /tmp/data.sql; rm /tmp/data.sql'
    if ($LASTEXITCODE -ne 0) { throw 'Kopieren fehlgeschlagen, in der Cloud wurde nichts geändert.' }
    Write-Host 'Fertig: Daten kopiert.'
}
finally {
    Remove-Item Env:TARGET_URL
}
