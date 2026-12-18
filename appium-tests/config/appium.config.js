import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ANDROID_ROOT = path.resolve(ROOT, '..', 'android');

export const appiumConfig = {
  appiumHost: process.env.APPIUM_HOST || '127.0.0.1',
  appiumPort: Number(process.env.APPIUM_PORT || 4723),
  liveMode: process.env.APPIUM_LIVE === 'true',
  androidRoot: ANDROID_ROOT,
  apkPath:
    process.env.ANDROID_APK_PATH ||
    path.join(ANDROID_ROOT, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk'),
  capabilities: {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'Android Emulator',
    'appium:appPackage': 'com.campany.safetransaction',
    'appium:appActivity': '.SplashActivity',
    'appium:appWaitActivity': '*',
    'appium:appWaitDuration': 30000,
    'appium:uiautomator2ServerLaunchTimeout': 60000,
    'appium:uiautomator2ServerInstallTimeout': 60000,
    'appium:adbExecTimeout': 60000,
    'appium:ignoreHiddenApiPolicyError': true,
    'appium:autoGrantPermissions': true
  },
  resultsDir: path.join(ROOT, 'Test Results'),
  excelDir: path.join(ROOT, 'Test Results', 'Excel'),
  htmlDir: path.join(ROOT, 'Test Results', 'HTML'),
  jsonDir: path.join(ROOT, 'Test Results', 'JSON'),
  xmlDir: path.join(ROOT, 'Test Results', 'XML'),
  screenshotsDir: path.join(ROOT, 'Test Results', 'Screenshots'),
  logsDir: path.join(ROOT, 'Test Results', 'Logs'),
  summaryDir: path.join(ROOT, 'Test Results', 'Summary'),
  reportsDir: path.join(ROOT, 'reports'),
  screenshotsLegacyDir: path.join(ROOT, 'screenshots'),
  logsLegacyDir: path.join(ROOT, 'logs')
};
