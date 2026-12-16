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
const gitCommit = (process.env.GIT_COMMIT || 'local').slice(0, 7);
const gitBranch = process.env.GIT_BRANCH || 'main';
const buildStatus = (process.env.BUILD_STATUS || 'success').toUpperCase();
const deployReady = process.env.DEPLOY_READY === 'true';
const executedAt = new Date().toISOString();
const reportsHistory = path.join(outSite, 'reports', 'history', `build-${buildNum}`);

fs.mkdirSync(reportsLatest, { recursive: true });
fs.mkdirSync(reportsHistory, { recursive: true });

const unit = readJsonSafe('backend/unit-results.json');
const audit = readJsonSafe('Vulnerability Test Results/audit-summary.json');
const selenium = readJsonSafe('selenium-tests/Test Results/JSON/execution-results.json');
const appium = readJsonSafe('appium-tests/Test Results/JSON/execution-results.json');
const loadSummary = readJsonSafe('load-tests/results/load-summary.json');
const loadFallback = readJsonSafe('load-tests/results/load-results.json');

const loadMetrics = loadSummary
  ? {
      virtualUsers: loadSummary.virtualUsers ?? 100,
      totalRequests: loadSummary.totalRequests ?? 0,
      passedRequests: loadSummary.passedRequests ?? 0,
      failedRequests: loadSummary.failedRequests ?? 0,
      rps: loadSummary.rps ?? 0,
      avgMs: loadSummary.avgMs ?? 0,
      minMs: loadSummary.minMs ?? 0,
      maxMs: loadSummary.maxMs ?? 0,
      p95Ms: loadSummary.p95Ms ?? 0,
      errorRatePct: loadSummary.errorRatePct ?? 0,
      durationSec: loadSummary.durationSec ?? 0
    }
  : {
      virtualUsers: loadFallback?.virtualUsers ?? 100,
      totalRequests: loadFallback?.totalRequests ?? 0,
      passedRequests: loadFallback?.successfulRequests ?? 0,
      failedRequests: loadFallback?.failedRequests ?? 0,
      rps: loadFallback?.rps ?? 0,
      avgMs: loadFallback?.responseTimeMs?.avg ?? 0,
      minMs: loadFallback?.responseTimeMs?.min ?? 0,
      maxMs: loadFallback?.responseTimeMs?.max ?? 0,
      p95Ms: loadFallback?.responseTimeMs?.p95 ?? 0,
      errorRatePct: loadFallback?.errorRatePercent ?? 0,
      durationSec: loadFallback?.durationSec ?? 0
    };

const rows = [
  {
    suite: 'Unit Tests — API & Security',
    total: unit?.total ?? 0,
    passed: unit?.passed ?? 0,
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
    total: loadMetrics.totalRequests,
    passed: loadMetrics.passedRequests,
    failed: loadMetrics.failedRequests
  }
];

const totalAll = rows.reduce((acc, r) => acc + r.total, 0);
const passedAll = rows.reduce((acc, r) => acc + r.passed, 0);
const failedAll = rows.reduce((acc, r) => acc + r.failed, 0);
const overallPassRate = totalAll ? ((passedAll / totalAll) * 100).toFixed(2) : '0.00';

const masterJson = {
  buildNumber: buildNum,
  executedAt,
  gitCommit,
  gitBranch,
  buildStatus,
  deploymentStatus: deployReady ? 'READY_FOR_PAGES' : 'BLOCKED_BY_FAILED_CHECK',
  overallPassRate: Number(overallPassRate),
  totals: { total: totalAll, passed: passedAll, failed: failedAll },
  suites: rows,
  loadTest: loadMetrics
};

fs.writeFileSync(path.join(reportsLatest, 'master-results.json'), JSON.stringify(masterJson, null, 2));
fs.writeFileSync(path.join(reportsHistory, 'master-results.json'), JSON.stringify(masterJson, null, 2));

const summaryMd = `# 📊 Master QA Automation & Deployment Summary (Build #${buildNum})

- **Workflow Run:** #${buildNum} | **Branch:** \`${gitBranch}\` | **Commit:** \`${gitCommit}\`
- **Executed At:** ${executedAt}
- **Web Build Status:** ${buildStatus} | **Deployment Gate:** ${deployReady ? 'APPROVED' : 'BLOCKED'}
- **Overall Pass Rate:** ${overallPassRate}% (${passedAll}/${totalAll} passed, ${failedAll} failed)

| Suite | Total | Passed | Failed | Pass Rate |
|---|---:|---:|---:|---:|
${rows
  .map((r) => {
    const rate = r.total ? ((r.passed / r.total) * 100).toFixed(2) : '0.00';
    return `| ${r.suite} | ${r.total} | ${r.passed} | ${r.failed} | ${rate}% |`;
  })
  .join('\n')}

## Baseline Load Test (${loadMetrics.virtualUsers} Virtual Users)
- **RPS:** ${loadMetrics.rps} req/sec
- **Average / Min / Max:** ${loadMetrics.avgMs} ms / ${loadMetrics.minMs} ms / ${loadMetrics.maxMs} ms
- **Error Rate:** ${loadMetrics.errorRatePct}%
- **Total Requests:** ${loadMetrics.totalRequests}
- **Test Duration:** ${loadMetrics.durationSec}s
`;

fs.writeFileSync(path.join(reportsLatest, 'summary.md'), summaryMd);
fs.writeFileSync(path.join(reportsHistory, 'summary.md'), summaryMd);

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Master QA Reports — Build #${buildNum}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif; background: #060b19; color: #f8fafc; margin: 0; padding: 32px 20px; }
    .wrap { max-width: 1120px; margin: 0 auto; }
    .hdr { background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 28px; margin-bottom: 24px; }
    .hdr h1 { margin: 0 0 8px 0; font-size: 24px; color: #ffffff; }
    .meta { color: #94a3b8; font-size: 13px; display: flex; flex-wrap: wrap; gap: 16px; margin-top: 10px; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .card { background: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 18px; }
    .card-label { color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; }
    .card-val { font-size: 26px; font-weight: 700; margin-top: 6px; color: #ffffff; }
    .panel { background: #0f172a; border: 1px solid #1e293b; border-radius: 14px; padding: 22px; margin-bottom: 24px; overflow-x: auto; }
    .panel h2 { margin: 0 0 14px 0; font-size: 18px; color: #ffffff; }
    table { width: 100%; border-collapse: collapse; min-width: 580px; }
    th, td { padding: 12px 14px; border-bottom: 1px solid #1e293b; font-size: 14px; text-align: left; }
    th { color: #94a3b8; font-weight: 600; background: #0b132b; }
    .right { text-align: right; font-variant-numeric: tabular-nums; }
    .ok { color: #34d399; font-weight: 700; }
    .bad { color: #f87171; font-weight: 700; }
    a { color: #38bdf8; font-weight: 600; text-decoration: none; }
    a:hover { text-decoration: underline; }
    ul.links { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
    ul.links li a { display: block; padding: 14px 16px; background: #0b132b; border: 1px solid #1e293b; border-radius: 10px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hdr">
      <h1>📊 Master QA Automation &amp; Deployment Summary (Build #${buildNum})</h1>
      <p style="margin:0;color:#cbd5e1">UPI Security Assessment System — Automated Test, Security &amp; Deployment Report</p>
      <div class="meta">
        <span>Branch: <strong>${gitBranch}</strong></span>
        <span>Commit: <strong>${gitCommit}</strong></span>
        <span>Executed: <strong>${executedAt}</strong></span>
        <span><a href="../../">← Open Live UPI Web App</a></span>
      </div>
    </div>

    <div class="cards">
      <div class="card"><div class="card-label">Overall Pass Rate</div><div class="card-val ${failedAll === 0 && totalAll > 0 ? 'ok' : 'bad'}">${overallPassRate}%</div></div>
      <div class="card"><div class="card-label">Build Status</div><div class="card-val ${buildStatus === 'SUCCESS' ? 'ok' : 'bad'}">${buildStatus}</div></div>
      <div class="card"><div class="card-label">Deployment Status</div><div class="card-val ${deployReady ? 'ok' : 'bad'}">${deployReady ? 'PASSED' : 'BLOCKED'}</div></div>
      <div class="card"><div class="card-label">Baseline RPS (100 VUs)</div><div class="card-val" style="color:#38bdf8">${loadMetrics.rps} req/s</div></div>
    </div>

    <div class="panel">
      <h2>Suite Execution Matrix</h2>
      <table>
        <thead>
          <tr><th>Suite</th><th class="right">Total</th><th class="right">Passed</th><th class="right">Failed</th><th class="right">Pass Rate</th></tr>
        </thead>
        <tbody>
${rows
  .map((r) => {
    const rate = r.total ? ((r.passed / r.total) * 100).toFixed(2) : '0.00';
    const cls = r.total > 0 && r.failed === 0 ? 'ok' : 'bad';
    return `          <tr><td>${r.suite}</td><td class="right">${r.total}</td><td class="right ok">${r.passed}</td><td class="right ${r.failed > 0 ? 'bad' : ''}">${r.failed}</td><td class="right ${cls}">${rate}%</td></tr>`;
  })
  .join('\n')}
        </tbody>
      </table>
    </div>

    <div class="panel">
      <h2>Baseline Load Test (100 Virtual Users — k6)</h2>
      <table>
        <tbody>
          <tr><th>Requests Per Second (RPS)</th><td style="color:#38bdf8;font-weight:700">${loadMetrics.rps} req/sec</td><th>Total Requests</th><td>${loadMetrics.totalRequests}</td></tr>
          <tr><th>Average / Min / Max Response Time</th><td>${loadMetrics.avgMs} ms / ${loadMetrics.minMs} ms / ${loadMetrics.maxMs} ms</td><th>Test Duration</th><td>${loadMetrics.durationSec}s</td></tr>
          <tr><th>P95 Response Time</th><td>${loadMetrics.p95Ms} ms</td><th>Error Rate</th><td class="${Number(loadMetrics.errorRatePct) === 0 ? 'ok' : 'bad'}">${loadMetrics.errorRatePct}%</td></tr>
        </tbody>
      </table>
    </div>

    <div class="panel">
      <h2>Detailed Artifacts &amp; Reports</h2>
      <ul class="links">
        <li><a href="./execution-report.html">Selenium Live Web E2E Report</a></li>
        <li><a href="./appium-report.html">Appium Android E2E Report</a></li>
        <li><a href="./load-test-report.html">k6 100-VU Load Test Report</a></li>
        <li><a href="./master-results.json">Master JSON Results</a></li>
        <li><a href="./summary.md">Markdown Summary</a></li>
      </ul>
    </div>
  </div>
</body>
</html>`;

fs.writeFileSync(path.join(reportsLatest, 'index.html'), html);
fs.writeFileSync(path.join(reportsHistory, 'index.html'), html);

const copyIfExists = (src, destName) => {
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(reportsLatest, destName));
    fs.copyFileSync(src, path.join(reportsHistory, destName));
  }
};

copyIfExists('selenium-tests/Test Results/HTML/execution-report.html', 'execution-report.html');
copyIfExists('appium-tests/Test Results/HTML/execution-report.html', 'appium-report.html');
copyIfExists('load-tests/results/load-test-report.html', 'load-test-report.html');

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryMd + '\n');
}
console.log(`Master QA portal compiled (${overallPassRate}% across ${totalAll} checks).`);
