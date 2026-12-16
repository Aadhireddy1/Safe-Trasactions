import { Builder } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';
import { config } from '../config/env.js';

export async function createChromeDriver({ width = 1440, height = 900 } = {}) {
  const options = new chrome.Options();
  if (config.headless) {
    options.addArguments('--headless=new');
  }
  options.addArguments(
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    `--window-size=${width},${height}`
  );

  const builder = new Builder().forBrowser('chrome').setChromeOptions(options);
  return builder.build();
}
