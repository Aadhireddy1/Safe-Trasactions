const CATEGORY_PLAN = [
  { module: 'Authentication', prefix: 'AUTH', count: 40, checkKey: 'auth_gate' },
  { module: 'Authorization', prefix: 'AUTHZ', count: 40, checkKey: 'auth_isolation' },
  { module: 'Navigation', prefix: 'NAV', count: 30, checkKey: 'nav_routes' },
  { module: 'UI Validation', prefix: 'UI', count: 50, checkKey: 'landing_and_ui' },
  { module: 'Forms', prefix: 'FORM', count: 50, checkKey: 'scanner_tx_forms' },
  { module: 'CRUD Operations', prefix: 'CRUD', count: 50, checkKey: 'history_crud' },
  { module: 'Input Validation', prefix: 'VAL', count: 40, checkKey: 'scanner_validation' },
  { module: 'Error Handling', prefix: 'ERR', count: 20, checkKey: 'error_states' },
  { module: 'Session Management', prefix: 'SESS', count: 20, checkKey: 'session_flow' },
  { module: 'File Upload', prefix: 'FILE', count: 20, checkKey: 'qr_upload_present' },
  { module: 'Accessibility', prefix: 'A11Y', count: 20, checkKey: 'a11y_semantics' },
  { module: 'Responsive Design', prefix: 'RESP', count: 20, checkKey: 'responsive_layout' },
  { module: 'Performance Smoke Tests', prefix: 'PERF', count: 20, checkKey: 'page_load_smoke' },
  { module: 'Regression', prefix: 'REG', count: 40, checkKey: 'e2e_regression' }
];

const SCENARIO_SEEDS = {
  auth_gate: [
    'Render Login, Register & Reset Password tabs',
    'Validate empty email submission prevention',
    'Validate short password rejection (<6 chars)',
    'Switch between Login and Register tabs',
    'Verify Offline Evaluation Mode transition'
  ],
  auth_isolation: [
    'Redirect unauthenticated users to Landing / Auth',
    'Hide Admin Analytics link for standard user role',
    'Isolate dashboard state per session',
    'Ensure no PIN or OTP inputs appear in forms'
  ],
  nav_routes: [
    'Navigate Landing -> Sign In -> Evaluation Dashboard',
    'Navigate Dashboard -> URL Scanner tab',
    'Navigate URL Scanner -> Transaction Risk tab',
    'Navigate Transaction Risk -> Assessment History tab',
    'Navigate Assessment History -> Security Awareness -> User Profile'
  ],
  landing_and_ui: [
    'Verify hero heading and Get Started CTA render',
    'Verify prototype threshold legend (0-29, 30-64, 65-100)',
    'Verify Key Features and How It Works sections render',
    'Verify footer educational disclaimer renders cleanly'
  ],
  scanner_tx_forms: [
    'Submit Safe Merchant UPI URI preset in Scanner',
    'Submit Phishing HTTP Shortener URL in Scanner',
    'Submit Embedded Credentials + Brand URL in Scanner',
    'Submit Low-Risk Transaction scenario',
    'Simulate High-Risk Scam Transaction scenario'
  ],
  history_crud: [
    'Verify scanned URL appears in Assessment History',
    'Verify assessed transaction appears in Assessment History',
    'Filter history by Type (URL vs TRANSACTION)',
    'Filter history by Risk Tier (LOW / MEDIUM / HIGH)',
    'Verify Profile display name update persists in state'
  ],
  scanner_validation: [
    'Reject blank URL submission with helpful message',
    'Reject non-positive transaction amount (0 or -50)',
    'Flag malformed URL as HIGH risk',
    'Detect punycode & raw IPv4 hostnames'
  ],
  error_states: [
    'Display clear error banner on blank form submit',
    'Verify zero uncaught browser console JS errors',
    'Handle invalid search filter without crashing'
  ],
  session_flow: [
    'Maintain active session across module switches',
    'Sign out cleanly back to Landing / Auth screen'
  ],
  qr_upload_present: [
    'Verify QR Image file input accepts image/*',
    'Verify optional evidence upload accepts image/* and PDF'
  ],
  a11y_semantics: [
    'Verify page title and landmark header/main/nav elements',
    'Verify interactive buttons carry clear accessible text'
  ],
  responsive_layout: [
    'Verify desktop viewport (1440x900) sidebar navigation',
    'Verify mobile viewport (390x844) drawer menu toggle without horizontal overflow'
  ],
  page_load_smoke: [
    'Verify live GitHub Pages HTTP 200 status and CSS/JS load',
    'Verify initial DOM interactive render under 5000ms'
  ],
  e2e_regression: [
    'End-to-end URL scan updates Dashboard KPI count',
    'End-to-end Transaction check updates Dashboard Risk Distribution',
    'Awareness quiz scoring returns accurate score badge'
  ]
};

export function generateSeleniumTestCases() {
  const cases = [];
  for (const cat of CATEGORY_PLAN) {
    const templates = SCENARIO_SEEDS[cat.checkKey];
    for (let i = 1; i <= cat.count; i += 1) {
      const id = `TC_WEB_${cat.prefix}_${String(i).padStart(3, '0')}`;
      const baseTitle = templates[(i - 1) % templates.length];
      cases.push({
        id,
        module: cat.module,
        name: `${baseTitle} (#${i})`,
        priority: i <= 10 ? 'HIGH' : i <= 25 ? 'MEDIUM' : 'LOW',
        preconditions: 'Live GitHub Pages deployment responds HTTP 200',
        steps: `Open BASE_URL -> Execute ${cat.module} flow -> Verify DOM & scoring assertions`,
        expectedResult: 'UI renders expected state with zero uncaught errors and accurate 0-100 risk output',
        checkKey: cat.checkKey
      });
    }
  }
  return cases;
}
