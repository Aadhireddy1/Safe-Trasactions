import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const baseUrl = (process.env.BASE_URL || 'https://aadhireddy1.github.io/Safe-Trasactions/').trim();

if (
  !process.env.ALLOW_LOCALHOST &&
  /^(https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?/i.test(baseUrl)
) {
  throw new Error(
    `Refusing to run Selenium against local address (${baseUrl}). Set BASE_URL to your live GitHub Pages deployment.`
  );
}

export const config = {
  baseUrl: baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`,
  headless: process.env.HEADLESS !== 'false',
  timeoutMs: Number(process.env.SELENIUM_TIMEOUT_MS || 15000),
  resultsDir: path.join(ROOT, 'Test Results'),
  excelDir: path.join(ROOT, 'Test Results', 'Excel'),
  htmlDir: path.join(ROOT, 'Test Results', 'HTML'),
  jsonDir: path.join(ROOT, 'Test Results', 'JSON'),
  xmlDir: path.join(ROOT, 'Test Results', 'XML'),
  screenshotsDir: path.join(ROOT, 'Test Results', 'Screenshots'),
  logsDir: path.join(ROOT, 'Test Results', 'Logs'),
  summaryDir: path.join(ROOT, 'Test Results', 'Summary')
};
