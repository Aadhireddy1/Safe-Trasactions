import http from 'k6/http';
import { check, sleep } from 'k6';

const TARGET_URL = __ENV.TARGET_URL || 'http://127.0.0.1:4000';
const MODE = __ENV.LOAD_MODE || 'baseline';

const SCENARIOS = {
  baseline: {
    executor: 'ramping-vus',
    startVUs: 10,
    stages: [
      { duration: '10s', target: 100 },
      { duration: '25s', target: 100 },
      { duration: '5s', target: 0 }
    ],
    gracefulRampDown: '5s'
  },
  stress: {
    executor: 'ramping-vus',
    stages: [
      { duration: '20s', target: 200 },
      { duration: '20s', target: 500 },
      { duration: '20s', target: 1000 },
      { duration: '10s', target: 0 }
    ]
  },
  spike: {
    executor: 'ramping-vus',
    stages: [
      { duration: '10s', target: 50 },
      { duration: '5s', target: 500 },
      { duration: '20s', target: 500 },
      { duration: '10s', target: 50 }
    ]
  },
  endurance: {
    executor: 'constant-vus',
    vus: 100,
    duration: '30m'
  }
};

export const options = {
  scenarios: {
    active_profile: SCENARIOS[MODE] || SCENARIOS.baseline
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500']
  }
};

export default function () {
  const health = http.get(`${TARGET_URL}/api/health`);
  check(health, { 'health 200': (r) => r.status === 200 });

  const scan = http.post(
    `${TARGET_URL}/api/scan/upi`,
    JSON.stringify({ input: 'https://paytm.com/merchant/checkout?order=123' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(scan, { 'scan 201': (r) => r.status === 201 });

  const tx = http.post(
    `${TARGET_URL}/api/transactions/assess`,
    JSON.stringify({
      amount: 1200,
      payeeTrust: 'EXISTING_MERCHANT',
      otpRequested: false,
      urgencyPressure: false
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(tx, { 'tx assess 201': (r) => r.status === 201 });

  const metrics = http.get(`${TARGET_URL}/api/dashboard/metrics`);
  check(metrics, { 'metrics 200': (r) => r.status === 200 });

  sleep(0.05);
}

export function handleSummary(data) {
  const reqs = data.metrics.http_reqs?.values?.count || 0;
  const rps = Number((data.metrics.http_reqs?.values?.rate || 0).toFixed(2));
  const dur = data.metrics.http_req_duration?.values || {};
  const failRate = data.metrics.http_req_failed?.values?.rate || 0;
  const failedRequests = Math.round(reqs * failRate);
  const passedRequests = Math.max(0, reqs - failedRequests);
  const durationSec = Number(((data.state?.testRunDurationMs || 40000) / 1000).toFixed(2));

  const summary = {
    executedAt: new Date().toISOString(),
    tool: 'k6',
    virtualUsers: 100,
    durationSec,
    totalRequests: reqs,
    passedRequests,
    failedRequests,
    rps,
    avgMs: Number((dur.avg || 0).toFixed(2)),
    minMs: Number((dur.min || 0).toFixed(2)),
    maxMs: Number((dur.max || 0).toFixed(2)),
    p95Ms: Number((dur['p(95)'] || 0).toFixed(2)),
    errorRatePct: Number((failRate * 100).toFixed(2))
  };

  return {
    'results/load-summary.json': JSON.stringify(summary, null, 2),
    'results/performance-report.md': `# Performance & Load Testing Report (k6 — 100 VUs)\n\n- **Executed:** ${summary.executedAt}\n- **Virtual Users:** ${summary.virtualUsers}\n- **Duration:** ${summary.durationSec}s\n- **Total Requests:** ${summary.totalRequests}\n- **Passed / Failed:** ${summary.passedRequests} / ${summary.failedRequests}\n- **RPS:** ${summary.rps} req/sec\n- **Response Time (Avg / Min / Max / P95):** ${summary.avgMs} ms / ${summary.minMs} ms / ${summary.maxMs} ms / ${summary.p95Ms} ms\n- **Error Rate:** ${summary.errorRatePct}%\n`
  };
}
