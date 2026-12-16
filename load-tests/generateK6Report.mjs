import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RESULTS_DIR = path.join(__dirname, 'results');

async function main() {
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  const summaryPath = path.join(RESULTS_DIR, 'load-summary.json');
  if (!fs.existsSync(summaryPath)) {
    console.error(`Missing ${summaryPath}. Run k6 first before generating report.`);
    process.exit(1);
  }

  const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>UPI Security — k6 Baseline Load Test Report (100 VUs)</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #060b19; color: #f8fafc; margin: 0; padding: 32px 20px; }
    .container { max-width: 960px; margin: 0 auto; }
    .card { background: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 24px; margin-bottom: 20px; }
    h1, h2 { margin-top: 0; color: #ffffff; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-top: 16px; }
    .stat { background: #0b132b; border: 1px solid #1e293b; border-radius: 10px; padding: 16px; }
    .stat-label { color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; }
    .stat-value { color: #38bdf8; font-size: 24px; font-weight: 700; margin-top: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #1e293b; }
    th { color: #94a3b8; font-size: 13px; }
    .pass { color: #34d399; font-weight: 700; }
    .fail { color: #f87171; font-weight: 700; }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <h1>Baseline Load Test Report (100 Virtual Users — k6)</h1>
      <p style="color:#94a3b8">Executed: ${summary.executedAt || new Date().toISOString()} | Tool: ${summary.tool || 'k6'} | Duration: ${summary.durationSec}s</p>
      <div class="grid">
        <div class="stat"><div class="stat-label">Requests Per Second</div><div class="stat-value">${summary.rps} req/s</div></div>
        <div class="stat"><div class="stat-label">Avg Latency</div><div class="stat-value">${summary.avgMs} ms</div></div>
        <div class="stat"><div class="stat-label">Min / Max Latency</div><div class="stat-value">${summary.minMs} / ${summary.maxMs} ms</div></div>
        <div class="stat"><div class="stat-label">P95 Latency</div><div class="stat-value">${summary.p95Ms} ms</div></div>
        <div class="stat"><div class="stat-label">Total Requests</div><div class="stat-value">${summary.totalRequests}</div></div>
        <div class="stat"><div class="stat-label">Error Rate</div><div class="stat-value ${Number(summary.errorRatePct) === 0 ? 'pass' : 'fail'}">${summary.errorRatePct}%</div></div>
      </div>
    </div>
    <div class="card">
      <h2>Threshold &amp; Status Verification</h2>
      <table>
        <thead><tr><th>Metric</th><th>Value</th><th>Status</th></tr></thead>
        <tbody>
          <tr><td>Virtual Users</td><td>${summary.virtualUsers} VUs (Ramp-Up -&gt; Sustained -&gt; Ramp-Down)</td><td class="pass">EXECUTED</td></tr>
          <tr><td>Passed Requests</td><td>${summary.passedRequests}</td><td class="pass">OK</td></tr>
          <tr><td>Failed Requests</td><td>${summary.failedRequests}</td><td class="${summary.failedRequests === 0 ? 'pass' : 'fail'}">${summary.failedRequests === 0 ? '0 FAILURES' : 'CHECK ERRORS'}</td></tr>
          <tr><td>P95 Latency &lt; 500ms</td><td>${summary.p95Ms} ms</td><td class="${summary.p95Ms < 500 ? 'pass' : 'fail'}">${summary.p95Ms < 500 ? 'PASS' : 'WARN'}</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</body>
</html>`;

  fs.writeFileSync(path.join(RESULTS_DIR, 'load-test-report.html'), html);

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Baseline Load Test (k6)');
  ws.columns = [
    { header: 'Metric', key: 'metric', width: 32 },
    { header: 'Measured Value', key: 'value', width: 28 }
  ];
  ws.getRow(1).font = { bold: true };
  [
    { metric: 'Tool', value: summary.tool || 'k6' },
    { metric: 'Virtual Users', value: summary.virtualUsers },
    { metric: 'Test Duration (s)', value: summary.durationSec },
    { metric: 'Total Requests', value: summary.totalRequests },
    { metric: 'Passed Requests', value: summary.passedRequests },
    { metric: 'Failed Requests', value: summary.failedRequests },
    { metric: 'Requests Per Second (RPS)', value: summary.rps },
    { metric: 'Average Response Time (ms)', value: summary.avgMs },
    { metric: 'Minimum Response Time (ms)', value: summary.minMs },
    { metric: 'Maximum Response Time (ms)', value: summary.maxMs },
    { metric: 'P95 Response Time (ms)', value: summary.p95Ms },
    { metric: 'Error Rate (%)', value: `${summary.errorRatePct}%` }
  ].forEach((row) => ws.addRow(row));
  await wb.xlsx.writeFile(path.join(RESULTS_DIR, 'Performance_Load_Report.xlsx'));

  console.log(`Generated k6 HTML & Excel reports in ${RESULTS_DIR}`);
}

main();
