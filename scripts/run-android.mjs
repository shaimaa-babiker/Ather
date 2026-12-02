import { execFileSync, spawn } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IS_WIN = process.platform === 'win32';
const JAVA_EXE = IS_WIN ? 'java.exe' : 'java';
const ADB_EXE = IS_WIN ? 'adb.exe' : 'adb';

/**
 * Resolve the first directory containing the expected binary relative path.
 */
function findFirstDir(candidates, relBinary) {
  for (const dir of candidates) {
    if (dir && existsSync(path.join(dir, relBinary))) {
      return dir;
    }
  }
  return null;
}

/**
 * Locate Android Studio's JBR or a configured JAVA_HOME directory.
 */
function resolveJavaHome() {
  const candidates = [
    process.env.JAVA_HOME,
    'C:\\Program Files\\Android\\Android Studio\\jbr',
    'C:\\Program Files\\Android\\Android Studio\\jre',
  ];
  return findFirstDir(candidates, path.join('bin', JAVA_EXE));
}

/**
 * Locate the Android SDK directory containing platform-tools/adb.
 */
function resolveAndroidHome() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    localAppData ? path.join(localAppData, 'Android', 'Sdk') : '',
  ];
  return findFirstDir(candidates, path.join('platform-tools', ADB_EXE));
}

/**
 * Write android/local.properties when missing so Gradle always knows sdk.dir.
 */
function ensureLocalProperties(androidHome) {
  const androidDir = path.join(ROOT_DIR, 'android');
  const localProps = path.join(androidDir, 'local.properties');
  if (existsSync(androidDir) && !existsSync(localProps)) {
    const normalized = androidHome.replace(/\\/g, '/');
    writeFileSync(localProps, `sdk.dir=${normalized}\n`, 'utf8');
  }
}

function main() {
  const javaHome = resolveJavaHome();
  if (!javaHome) {
    console.error('Could not locate JAVA_HOME (checked JAVA_HOME and Android Studio JBR).');
    process.exit(1);
  }

  const androidHome = resolveAndroidHome();
  if (!androidHome) {
    console.error('Could not locate Android SDK (checked ANDROID_HOME and %LOCALAPPDATA%\\Android\\Sdk).');
    process.exit(1);
  }

  const pathSep = IS_WIN ? ';' : ':';
  const env = {
    ...process.env,
    JAVA_HOME: javaHome,
    ANDROID_HOME: androidHome,
    ANDROID_SDK_ROOT: androidHome,
    EXPO_NO_TELEMETRY: '1',
    PATH: [
      path.join(javaHome, 'bin'),
      path.join(androidHome, 'platform-tools'),
      process.env.PATH || '',
    ].join(pathSep),
  };

  console.log(`[1/3] JAVA_HOME:    ${javaHome}`);
  console.log(`[1/3] ANDROID_HOME: ${androidHome}`);
  ensureLocalProperties(androidHome);

  console.log('[2/3] Checking adb devices...');
  try {
    execFileSync(path.join(androidHome, 'platform-tools', ADB_EXE), ['devices'], {
      env,
      stdio: 'inherit',
      timeout: 15000,
    });
  } catch (err) {
    console.warn(`adb devices check warning: ${err.message}`);
  }

  const expoCli = path.join(ROOT_DIR, 'node_modules', 'expo', 'bin', 'cli');
  console.log('[3/3] Starting Expo Android build (expo run:android)...');
  const child = spawn(process.execPath, [expoCli, 'run:android', ...process.argv.slice(2)], {
    cwd: ROOT_DIR,
    env,
    stdio: 'inherit',
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
    } else {
      process.exit(code ?? 1);
    }
  });
}

main();
