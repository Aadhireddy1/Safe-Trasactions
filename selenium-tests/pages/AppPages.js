import { By } from 'selenium-webdriver';
import { BasePage } from './BasePage.js';

export class LandingPage extends BasePage {
  get getStartedBtn() {
    return By.xpath("//button[contains(., 'Get Started')]");
  }
  get signInBtn() {
    return By.xpath("//button[contains(., 'Sign In')]");
  }
  get featuresSection() {
    return By.id('features');
  }
  get howItWorksSection() {
    return By.id('how-it-works');
  }
  get awarenessSection() {
    return By.id('awareness');
  }

  async clickGetStarted() {
    await this.click(this.getStartedBtn);
  }

  async clickSignIn() {
    await this.click(this.signInBtn);
  }
}

export class AuthPage extends BasePage {
  get offlineEvalBtn() {
    return By.xpath("//button[contains(., 'Offline Evaluation Mode')]");
  }
  get emailInput() {
    return By.css("input[type='email']");
  }
  get passwordInput() {
    return By.css("input[type='password']");
  }
  get submitBtn() {
    return By.css("button[type='submit']");
  }

  async enterOfflineMode() {
    await this.click(this.offlineEvalBtn);
  }
}

export class DashboardPage extends BasePage {
  navButton(label) {
    return By.xpath(`//aside//button[contains(., '${label}')]`);
  }

  async navigateTo(label) {
    await this.click(this.navButton(label));
  }
}

export class ScannerPage extends BasePage {
  get urlTextarea() {
    return By.css('textarea');
  }
  get analyzeBtn() {
    return By.xpath("//button[contains(., 'Analyze Security Risk')]");
  }
  get safePresetBtn() {
    return By.xpath("//button[contains(., 'Safe Merchant UPI')]");
  }
  get phishingPresetBtn() {
    return By.xpath("//button[contains(., 'Phishing HTTP Link')]");
  }
}

export class TransactionPage extends BasePage {
  get amountInput() {
    return By.css("input[type='number']");
  }
  get assessBtn() {
    return By.xpath("//button[contains(., 'Assess Transaction Risk')]");
  }
  get highPresetBtn() {
    return By.xpath("//button[contains(., 'Simulate High-Risk Scam')]");
  }
}
