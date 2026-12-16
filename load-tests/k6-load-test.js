import http from 'k6/http';
import { check, sleep } from 'k6';

const TARGET_URL = __ENV.TARGET_URL || 'http://127.0.0.1:4000';
const MODE = __ENV.LOAD_MODE || 'baseline';

const SCENARIOS = {
  baseline: {
    executor: 'constant-vus',
    vus: 100,
    duration: '60s'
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

  sleep(0.2);
}
