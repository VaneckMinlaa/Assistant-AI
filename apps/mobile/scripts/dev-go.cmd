@echo off
setlocal EnableExtensions
cd /d "%~dp0\.."

set "REACT_NATIVE_PACKAGER_HOSTNAME="
set "PORT=8081"
set "EXPO_NO_TELEMETRY=1"
set "ADB=D:\Android\Sdk\platform-tools\adb.exe"
if not exist "%ADB%" set "ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe"
if not exist "%ADB%" set "ADB="

echo [dev-go] Demarrage Expo Go (port %PORT%, offline = pas de login EAS)...

REM adb reverse en arriere-plan (ne bloque pas si adb rame)
if defined ADB (
  start "" /b "%ADB%" reverse tcp:%PORT% tcp:%PORT%
)

REM Pas de netstat/taskkill ici (pouvait bloquer le script sous Windows)
call npx --yes expo start --go --port %PORT% --offline --clear
endlocal
