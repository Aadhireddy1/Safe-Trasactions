import { remote } from 'webdriverio';
import { appiumConfig } from '../config/appium.config.js';

export async function createAppiumDriver() {
  const caps = {
    ...appiumConfig.capabilities,
    'appium:app': appiumConfig.apkPath
  };
  return remote({
    hostname: appiumConfig.appiumHost,
    port: appiumConfig.appiumPort,
    path: '/',
    capabilities: caps,
    logLevel: 'warn'
  });
}
