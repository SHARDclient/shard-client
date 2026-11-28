@echo off
cd /d "%~dp0"
title Shard Client

if not exist package.json (
  echo Die ZIP-Datei ist noch nicht entpackt.
  echo Rechtsklick auf die ZIP, "Alle extrahieren", dann start.bat im neuen Ordner starten.
  echo.
  pause
  exit /b
)

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js fehlt und wird jetzt installiert. Bitte bestaetige ggf. das Fenster.
  where winget >nul 2>nul
  if errorlevel 1 (
    echo Winget wurde nicht gefunden. Die Download-Seite wird geoeffnet.
    echo Installiere die LTS-Version und starte danach start.bat erneut.
    start https://nodejs.org
  ) else (
    winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
    echo.
    echo Fertig. Schliesse dieses Fenster und starte start.bat noch einmal.
  )
  echo.
  pause
  exit /b
)

if exist "node_modules\electron\dist\electron.exe" goto run

echo Erster Start: Shard laedt jetzt seine Dateien. Das dauert ein paar Minuten ...
call npm install --no-audit --no-fund
if errorlevel 1 goto fail
if exist "node_modules\electron\dist\electron.exe" goto run

echo.
echo Versuch 1: Programm-Paket herunterladen ...
set npm_config_loglevel=info
node node_modules\electron\install.js
if exist "node_modules\electron\dist\electron.exe" goto run

echo.
echo Versuch 2: ueber einen Spiegel-Server ...
set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
node node_modules\electron\install.js
set ELECTRON_MIRROR=
if exist "node_modules\electron\dist\electron.exe" goto run

echo.
echo Versuch 3: mit PowerShell ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0get-electron.ps1"
if exist "node_modules\electron\dist\electron.exe" goto run

:fail
echo.
echo Die Installation ist fehlgeschlagen. Lies die Meldungen oben.
echo Wenn dein Virenscanner electron.exe geloescht hat, erlaube den Shard-Ordner und starte erneut.
echo Mache sonst ein Foto vom Fenster und schicke es mir.
echo.
pause
exit /b

:run
if "%1"=="build" goto build
start "" "node_modules\electron\dist\electron.exe" .
exit /b

:build
echo.
echo Der Installer wird gebaut. Das dauert beim ersten Mal ein paar Minuten ...
call npm run dist
echo.
echo Fertig. Den Installer findest du im Ordner dist: Shard-Setup.exe
pause
exit /b
