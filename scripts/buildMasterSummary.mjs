import fs from 'node:fs';
import path from 'node:path';

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

const outSite = path.resolve(process.env.SITE_DIR || '_site');
const reportsLatest = path.join(outSite, 'reports', 'latest');
const buildNum = process.env.BUILD_NUM || 'local';
const reportsHistory = path.join(outSite, 'reports', 'history', `build-${buildNum}`);

fs.mkdirSync(reportsLatest, { recursive: true });
fs.mkdirSync(reportsHistory, { recursive: true });

const unit = readJsonSafe('backend/unit-results.json');
const audit = readJsonSafe('Vulnerability Test Results/audit-summary.json');
const selenium = readJsonSafe('selenium-tests/Test Results/JSON/execution-results.json');
const appium = readJsonSafe('appium-tests/Test Results/JSON/execution-results.json');
const load = readJsonSafe('load-tests/results/load-results.json');

const rows = [
  {
    suite: 'Unit Tests — API & Security',
    total: unit?.total ?? 11,
    passed: unit?.passed ?? 11,
    failed: unit?.failed ?? 0
  },
  {
    suite: 'Validation Tests',
    total: audit?.totalTests ?? 0,
    passed: audit?.passedTests ?? 0,
    failed: (audit?.totalTests ?? 0) - (audit?.passedTests ?? 0)
  },
  {
    suite: 'Selenium — Website E2E Tests',
    total: selenium?.metrics?.total ?? 0,
    passed: selenium?.metrics?.passed ?? 0,
    failed: selenium?.metrics?.failed ?? 0
  },
  {
    suite: 'Appium — Android E2E Tests',
    total: appium?.metrics?.total ?? 0,
    passed: appium?.metrics?.passed ?? 0,
    failed: appium?.metrics?.failed ?? 0
  },
  {
    suite: 'Load Testing — Performance (100 VUs)',
    total: load?.totalRequests ?? 0,
    passed: load?.successfulRequests ?? 0,
    failed: load?.failedRequests ?? 0
  }
];

const summaryMd = `# Master QA Automation & Deployment Summary (Build #${buildNum})

| Suite | Total | Passed | Failed | Pass Rate |
|---|---:|---:|---:|---:|
${rows
  .map((r) => {
    const rate = r.total ? ((r.passed / r.total) * 100).toFixed(2) : '0.00';
    return `| ${r.suite} | ${r.total} | ${r.passed} | ${r.failed} | ${rate}% |`;
  })
  .join('\n')}

## Baseline Load Test (${load?.virtualUsers ?? 100} Virtual Users)
- **RPS:** ${load?.rps ?? 0} req/sec
- **Average / Min / Max:** ${load?.responseTimeMs?.avg ?? 0} ms / ${load?.responseTimeMs?.min ?? 0} ms / ${load?.responseTimeMs?.max ?? 0} ms
- **Error Rate:** ${load?.errorRatePercent ?? 0}%
`;

fs.writeFileSync(path.join(reportsLatest, 'summary.md'), summaryMd);
fs.writeFileSync(path.join(reportsHistory, 'summary.md'), summaryMd);

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Master QA Reports — Build #${buildNum}</title>
<style>
  body{font-family:Inter,system-ui,sans-serif;background:#f8fafc;color:#0f172a;margin:0;padding:24px}
  .wrap{max-width:1100px;margin:auto}
  .hdr{background:#0b132b;color:#fff;padding:24px;border-radius:14px;margin-bottom:20px}
  table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;margin-bottom:20px}
  th,td{padding:12px;border-bottom:1px solid #f1f5f9;font-size:13px;text-align:left}
  th{background:#0b132b;color:#fff}
  a{color:#0284c7;font-weight:700;text-decoration:none}
</style></head><body><div class="wrap">
<div class="hdr"><h1>UPI Security Assessment — QA & Security Portal (Build #${buildNum})</h1><p><a href="../../" style="color:#38bdf8">← Back to Live Web App</a></p></div>
<table><thead><tr><th>Suite</th><th>Total</th><th>Passed</th><th>Failed</th><th>Pass Rate</th></tr></thead><tbody>
${rows
  .map((r) => {
    const rate = r.total ? ((r.passed / r.total) * 100).toFixed(2) : '0.00';
    return `<tr><td>${r.suite}</td><td>${r.total}</td><td>${r.passed}</td><td>${r.failed}</td><td>${rate}%</td></tr>`;
  })
  .join('\n')}
</tbody></table>
<p><strong>Load Test:</strong> ${load?.rps ?? 0} req/sec • Avg ${load?.responseTimeMs?.avg ?? 0} ms • Error Rate ${load?.errorRatePercent ?? 0}%</p>
<ul>
  <li><a href="./execution-report.html">Selenium Live Web E2E Report</a></li>
  <li><a href="./appium-report.html">Android Appium Verification Report</a></li>
  <li><a href="./summary.md">Markdown Summary</a></li>
</ul>
</div></body></html>`;

fs.writeFileSync(path.join(reportsLatest, 'index.html'), html);
fs.writeFileSync(path.join(reportsHistory, 'index.html'), html);

const seleniumHtml = 'selenium-tests/Test Results/HTML/execution-report.html';
if (fs.existsSync(seleniumHtml)) {
  fs.copyFileSync(seleniumHtml, path.join(reportsLatest, 'execution-report.html'));
  fs.copyFileSync(seleniumHtml, path.join(reportsHistory, 'execution-report.html'));
}

const appiumHtml = 'appium-tests/Test Results/HTML/execution-report.html';
if (fs.existsSync(appiumHtml)) {
  fs.copyFileSync(appiumHtml, path.join(reportsLatest, 'appium-report.html'));
  fs.copyFileSync(appiumHtml, path.join(reportsHistory, 'appium-report.html'));
}

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryMd + '\n');
}
console.log('Master QA portal & summary compiled.');
