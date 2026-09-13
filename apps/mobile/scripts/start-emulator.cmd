@echo off
setlocal EnableExtensions
set "ANDROID_HOME=%ANDROID_HOME%"
if not defined ANDROID_HOME set "ANDROID_HOME=D:\Android\Sdk"
set "ANDROID_AVD_HOME=%ANDROID_AVD_HOME%"
if not defined ANDROID_AVD_HOME set "ANDROID_AVD_HOME=D:\Android\AVD"
set "AVD=%ANDROID_AVD_NAME%"
if not defined AVD set "AVD=Pixel_10_Pro_XL"

set "EMU=%ANDROID_HOME%\emulator\emulator.exe"
set "ADB=%ANDROID_HOME%\platform-tools\adb.exe"

if not exist "%EMU%" (
  echo [emulator] Introuvable: %EMU%
  exit /b 1
)

"%ADB%" devices 2>nul | findstr /R "emulator-[0-9]*[ 	]*device" >nul
if not errorlevel 1 (
  echo [emulator] Un emulateur est deja en ligne.
  exit /b 0
)

echo [emulator] Demarrage de %AVD%...
start "" "%EMU%" -avd %AVD% -netdelay none -netspeed full
echo [emulator] Lance. Attends le boot, puis: npm run start:go
endlocal
