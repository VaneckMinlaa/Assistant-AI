@echo off
setlocal
set "PORT=%~1"
if "%PORT%"=="" set "PORT=8081"

set "ADB="
if defined ANDROID_HOME if exist "%ANDROID_HOME%\platform-tools\adb.exe" set "ADB=%ANDROID_HOME%\platform-tools\adb.exe"
if not defined ADB if exist "D:\Android\Sdk\platform-tools\adb.exe" set "ADB=D:\Android\Sdk\platform-tools\adb.exe"
if not defined ADB if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" set "ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe"

if not defined ADB exit /b 0

"%ADB%" reverse tcp:%PORT% tcp:%PORT% >nul 2>&1
"%ADB%" devices > "%TEMP%\vaneck-adb-devices.txt" 2>nul
findstr /B "emulator-" "%TEMP%\vaneck-adb-devices.txt" | findstr "device" > "%TEMP%\vaneck-emulators.txt" 2>nul
for /f "tokens=1" %%D in (%TEMP%\vaneck-emulators.txt) do (
  echo [dev-go] Ouverture Expo Go sur %%D  exp://127.0.0.1:%PORT%
  "%ADB%" -s %%D reverse tcp:%PORT% tcp:%PORT% >nul 2>&1
  "%ADB%" -s %%D shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:%PORT% >nul 2>&1
)
endlocal
