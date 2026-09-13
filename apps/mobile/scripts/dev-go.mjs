/**
 * Démarre Expo Go pour téléphone physique ET émulateur.
 *
 * - Physique : QR / URL LAN (IP auto-détectée par Expo)
 * - Émulateur : adb reverse 8081 → ouvre exp://127.0.0.1:8081
 *
 * Usage: npm run start:go
 */
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mobileRoot = path.resolve(__dirname, '..');
const isWin = process.platform === 'win32';

function findAdb() {
  const candidates = [
    process.env.ANDROID_HOME && path.join(process.env.ANDROID_HOME, 'platform-tools', isWin ? 'adb.exe' : 'adb'),
    process.env.ANDROID_SDK_ROOT && path.join(process.env.ANDROID_SDK_ROOT, 'platform-tools', isWin ? 'adb.exe' : 'adb'),
    'D:\\Android\\Sdk\\platform-tools\\adb.exe',
    path.join(os.homedir(), 'AppData', 'Local', 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
  ].filter(Boolean);

  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return isWin ? 'adb.exe' : 'adb';
}

function adb(adbPath, args) {
  try {
    return execFileSync(adbPath, args, { encoding: 'utf8' }).trim();
  } catch (err) {
    return String(err?.stdout || err?.stderr || '');
  }
}

function listDevices(adbPath) {
  const out = adb(adbPath, ['devices']);
  return out
    .split(/\r?\n/)
    .slice(1)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('*'))
    .map((l) => {
      const [serial, state] = l.split(/\s+/);
      return { serial, state };
    })
    .filter((d) => d.state === 'device');
}

function setupReverse(adbPath, devices) {
  for (const d of devices) {
    adb(adbPath, ['-s', d.serial, 'reverse', 'tcp:8081', 'tcp:8081']);
    console.log(`[dev-go] adb reverse 8081 OK → ${d.serial}`);
  }
}

function openOnEmulators(adbPath, devices) {
  const emulators = devices.filter((d) => d.serial.startsWith('emulator-'));
  for (const d of emulators) {
    adb(adbPath, [
      '-s',
      d.serial,
      'shell',
      'am',
      'start',
      '-a',
      'android.intent.action.VIEW',
      '-d',
      'exp://127.0.0.1:8081',
    ]);
    console.log(`[dev-go] Ouverture Expo Go sur ${d.serial}`);
  }
}

function lanIp() {
  const nets = os.networkInterfaces();
  for (const entries of Object.values(nets)) {
    for (const n of entries || []) {
      if (n.family === 'IPv4' && !n.internal && n.address.startsWith('192.168.')) {
        return n.address;
      }
    }
  }
  for (const entries of Object.values(nets)) {
    for (const n of entries || []) {
      if (n.family === 'IPv4' && !n.internal) return n.address;
    }
  }
  return null;
}

// Ne pas forcer 10.0.2.2 ni une IP LAN : Expo affiche le QR LAN,
// l'émulateur passe par adb reverse → 127.0.0.1
delete process.env.REACT_NATIVE_PACKAGER_HOSTNAME;

const adbPath = findAdb();
const devices = listDevices(adbPath);
const ip = lanIp();

console.log('[dev-go] Mode dual : téléphone physique + émulateur');
if (ip) console.log(`[dev-go] IP LAN (QR téléphone) : exp://${ip}:8081`);
console.log('[dev-go] Émulateur : exp://127.0.0.1:8081 (via adb reverse)');

if (devices.length === 0) {
  console.log('[dev-go] Aucun appareil adb pour l’instant — lance l’émulateur ou branche un téléphone USB.');
} else {
  setupReverse(adbPath, devices);
}

const expo = spawn(
  isWin ? 'npx.cmd' : 'npx',
  ['expo', 'start', '--go'],
  {
    cwd: mobileRoot,
    env: {
      ...process.env,
      EXPO_NO_TELEMETRY: '1',
    },
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: isWin,
  },
);

let opened = false;
function onReady(chunk) {
  const text = chunk.toString();
  process.stdout.write(text);
  if (!opened && /Waiting on|Metro waiting|Logs for your project/i.test(text)) {
    opened = true;
    const now = listDevices(adbPath);
    setupReverse(adbPath, now);
    openOnEmulators(adbPath, now);
  }
}

expo.stdout?.on('data', onReady);
expo.stderr?.on('data', (c) => process.stderr.write(c));

expo.on('exit', (code) => process.exit(code ?? 0));

// Re-applique reverse si un émulateur arrive plus tard
const timer = setInterval(() => {
  const now = listDevices(adbPath);
  if (now.length) setupReverse(adbPath, now);
}, 15000);
timer.unref?.();
