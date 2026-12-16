import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TARGET_URL = (process.env.TARGET_URL || 'http://127.0.0.1:4000').replace(/\/$/, '');
const VUS = Number(process.env.VUS || 100);
const DURATION_SEC = Number(process.env.DURATION_SEC || 60);
const RESULTS_DIR = path.join(__dirname, 'results');

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(2));
}

async function workerLoop(endAt, latencies, stats) {
  const endpoints = [
    () => fetch(`${TARGET_URL}/api/health`, { signal: AbortSignal.timeout(4000) }),
    () =>
      fetch(`${TARGET_URL}/api/scan/upi`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: 'upi://pay?pa=freshmart@okicici&pn=FreshMart&am=450' }),
        signal: AbortSignal.timeout(4000)
      }),
    () => fetch(`${TARGET_URL}/api/dashboard/metrics`, { signal: AbortSignal.timeout(4000) })
  ];
  let idx = 0;
  while (Date.now() < endAt) {
    const t0 = performance.now();
    try {
      const res = await endpoints[idx % endpoints.length]();
      await res.arrayBuffer();
      const dt = performance.now() - t0;
      latencies.push(dt);
      stats.total += 1;
      if (res.ok) stats.ok += 1;
      else stats.errors += 1;
    } catch {
      latencies.push(performance.now() - t0);
      stats.total += 1;
      stats.errors += 1;
    }
    idx += 1;
    await new Promise((r) => setTimeout(r, 25));
  }
}

async function main() {
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  const latencies = [];
  const stats = { total: 0, ok: 0, errors: 0 };

  const startMs = Date.now();
  const endAt = startMs + DURATION_SEC * 1000;

  await Promise.all(Array.from({ length: VUS }, () => workerLoop(endAt, latencies, stats)));

  const elapsedSec = Math.max(0.001, (Date.now() - startMs) / 1000);
  latencies.sort((a, b) => a - b);

  const avg = latencies.length
    ? Number((latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(2))
    : 0;
  const min = latencies.length ? Number(latencies[0].toFixed(2)) : 0;
  const max = latencies.length ? Number(latencies[latencies.length - 1].toFixed(2)) : 0;
  const p95 = percentile(latencies, 95);
  const p99 = percentile(latencies, 99);
  const rps = Number((stats.total / elapsedSec).toFixed(2));
  const errorRate = stats.total ? Number(((stats.errors / stats.total) * 100).toFixed(2)) : 0;

  const summary = {
    executedAt: new Date().toISOString(),
    targetUrl: TARGET_URL,
    virtualUsers: VUS,
    durationSec: Number(elapsedSec.toFixed(2)),
    totalRequests: stats.total,
    successfulRequests: stats.ok,
    failedRequests: stats.errors,
    rps,
    responseTimeMs: { min, avg, max, p95, p99 },
    errorRatePercent: errorRate
  };

  fs.writeFileSync(path.join(RESULTS_DIR, 'load-results.json'), JSON.stringify(summary, null, 2));

  const md = `# Baseline Performance & Load Test Report

- **Target API:** ${TARGET_URL}
- **Concurrent Virtual Users (VUs):** ${VUS}
- **Duration:** ${summary.durationSec}s
- **Total Requests:** ${stats.total}
- **Requests Per Second (RPS):** ${rps} req/sec
- **Response Times (ms):** Avg ${avg} ms | Min ${min} ms | Max ${max} ms | P95 ${p95} ms | P99 ${p99} ms
- **Error Rate:** ${errorRate}%
`;
  fs.writeFileSync(path.join(RESULTS_DIR, 'performance-report.md'), md);

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Performance Results');
  ws.columns = [
    { header: 'Metric', key: 'metric', width: 32 },
    { header: 'Value', key: 'value', width: 36 }
  ];
  ws.getRow(1).font = { bold: true };
  Object.entries({
    'Virtual Users (VUs)': VUS,
    'Duration (sec)': summary.durationSec,
    'Total Requests': stats.total,
    'Successful Requests': stats.ok,
    'Failed Requests': stats.errors,
    'Requests Per Second (RPS)': `${rps} req/sec`,
    'Average Response Time': `${avg} ms`,
    'Minimum Response Time': `${min} ms`,
    'Maximum Response Time': `${max} ms`,
    'P95 Response Time': `${p95} ms`,
    'P99 Response Time': `${p99} ms`,
    'Error Rate': `${errorRate}%`
  }).forEach(([metric, value]) => ws.addRow({ metric, value: String(value) }));
  await wb.xlsx.writeFile(path.join(RESULTS_DIR, 'Performance_Load_Report.xlsx'));

  console.log(`Load Test Complete: ${stats.total} reqs in ${summary.durationSec}s (${rps} RPS, avg ${avg}ms, err ${errorRate}%)`);
}

main();
