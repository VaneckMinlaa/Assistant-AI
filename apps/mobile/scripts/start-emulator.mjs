/**
 * Lance l'AVD Pixel_10_Pro_XL si aucun émulateur n'est déjà connecté.
 * Usage: npm run emulator
 */
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const isWin = process.platform === 'win32';
const sdk =
  process.env.ANDROID_HOME ||
  process.env.ANDROID_SDK_ROOT ||
  'D:\\Android\\Sdk';
const avdHome = process.env.ANDROID_AVD_HOME || 'D:\\Android\\AVD';
const avdName = process.env.ANDROID_AVD_NAME || 'Pixel_10_Pro_XL';
const adb = path.join(sdk, 'platform-tools', isWin ? 'adb.exe' : 'adb');
const emulator = path.join(sdk, 'emulator', isWin ? 'emulator.exe' : 'emulator');

function devices() {
  try {
    const out = execFileSync(adb, ['devices'], { encoding: 'utf8' });
    return out
      .split(/\r?\n/)
      .slice(1)
      .filter((l) => /\semulator-\d+\s+device/.test(l));
  } catch {
    return [];
  }
}

if (!fs.existsSync(emulator)) {
  console.error(`[emulator] Introuvable: ${emulator}`);
  process.exit(1);
}

if (devices().length) {
  console.log('[emulator] Un émulateur est déjà en ligne.');
  process.exit(0);
}

console.log(`[emulator] Démarrage de ${avdName}…`);
const child = spawn(
  emulator,
  ['-avd', avdName, '-netdelay', 'none', '-netspeed', 'full'],
  {
    env: {
      ...process.env,
      ANDROID_HOME: sdk,
      ANDROID_SDK_ROOT: sdk,
      ANDROID_AVD_HOME: avdHome,
    },
    detached: true,
    stdio: 'ignore',
  },
);
child.unref();
console.log('[emulator] Lancé. Attends le boot, puis: npm run start:go');
