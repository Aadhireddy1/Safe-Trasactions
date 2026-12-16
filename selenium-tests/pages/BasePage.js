import fs from 'node:fs';
import path from 'node:path';
import { By, until } from 'selenium-webdriver';
import { config } from '../config/env.js';

export class BasePage {
  constructor(driver) {
    this.driver = driver;
  }

  async open(subPath = '') {
    const target = subPath ? `${config.baseUrl}${subPath.replace(/^\//, '')}` : config.baseUrl;
    await this.driver.get(target);
  }

  async waitVisible(locator, timeout = config.timeoutMs) {
    const el = await this.driver.wait(until.elementLocated(locator), timeout);
    await this.driver.wait(until.elementIsVisible(el), timeout);
    return el;
  }

  async click(locator) {
    const el = await this.waitVisible(locator);
    await el.click();
  }

  async type(locator, text) {
    const el = await this.waitVisible(locator);
    await el.clear();
    await el.sendKeys(text);
  }

  async getText(locator) {
    const el = await this.waitVisible(locator);
    return el.getText();
  }

  async captureScreenshot(name) {
    fs.mkdirSync(config.screenshotsDir, { recursive: true });
    const safe = name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filePath = path.join(config.screenshotsDir, `${safe}.png`);
    const base64 = await this.driver.takeScreenshot();
    fs.writeFileSync(filePath, base64, 'base64');
    return filePath;
  }

  async getBodyText() {
    const body = await this.waitVisible(By.tagName('body'));
    return body.getText();
  }
}
