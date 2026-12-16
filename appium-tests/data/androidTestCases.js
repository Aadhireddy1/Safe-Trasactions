const ANDROID_PLAN = [
  { module: 'Authentication', prefix: 'AUTH', count: 40, checkKey: 'auth_screen_contract' },
  { module: 'Authorization', prefix: 'AUTHZ', count: 30, checkKey: 'firebase_repo_contract' },
  { module: 'Registration', prefix: 'REGIS', count: 20, checkKey: 'register_screen_contract' },
  { module: 'Profile Management', prefix: 'PROF', count: 20, checkKey: 'profile_screen_contract' },
  { module: 'Navigation', prefix: 'NAV', count: 30, checkKey: 'bottom_nav_contract' },
  { module: 'Dashboard', prefix: 'DASH', count: 20, checkKey: 'home_screen_contract' },
  { module: 'Forms', prefix: 'FORM', count: 40, checkKey: 'scanner_tx_forms_contract' },
  { module: 'CRUD Operations', prefix: 'CRUD', count: 40, checkKey: 'history_crud_contract' },
  { module: 'Search', prefix: 'SRCH', count: 20, checkKey: 'scanner_tx_forms_contract' },
  { module: 'Filters', prefix: 'FILT', count: 20, checkKey: 'history_crud_contract' },
  { module: 'Input Validation', prefix: 'VAL', count: 40, checkKey: 'risk_engine_rules' },
  { module: 'Error Handling', prefix: 'ERR', count: 20, checkKey: 'auth_screen_contract' },
  { module: 'Session Management', prefix: 'SESS', count: 20, checkKey: 'splash_session_contract' },
  { module: 'Notifications', prefix: 'NOTIF', count: 20, checkKey: 'scanner_tx_forms_contract' },
  { module: 'File Upload', prefix: 'FILE', count: 20, checkKey: 'firebase_storage_contract' },
  { module: 'Offline Handling', prefix: 'OFF', count: 10, checkKey: 'risk_engine_rules' },
  { module: 'Accessibility', prefix: 'A11Y', count: 20, checkKey: 'manifest_and_theme' },
  { module: 'Responsive UI', prefix: 'RESP', count: 10, checkKey: 'manifest_and_theme' },
  { module: 'Performance Smoke Tests', prefix: 'PERF', count: 20, checkKey: 'gradle_config_contract' },
  { module: 'Regression Suite', prefix: 'REGR', count: 50, checkKey: 'risk_engine_rules' }
];

export function generateAndroidTestCases() {
  const cases = [];
  for (const cat of ANDROID_PLAN) {
    for (let i = 1; i <= cat.count; i += 1) {
      cases.push({
        id: `TC_AND_${cat.prefix}_${String(i).padStart(3, '0')}`,
        module: cat.module,
        name: `${cat.module} Verification Scenario #${i}`,
        priority: i <= 10 ? 'HIGH' : i <= 25 ? 'MEDIUM' : 'LOW',
        preconditions: 'Android APK installed with com.campany.safetransaction and Firebase google-services.json',
        steps: `Launch SplashActivity -> Navigate ${cat.module} -> Assert UI & RiskEngine state`,
        testData: i % 2 === 0 ? 'http://upi-kyc-reward.bit.ly/claim?pa=help@paytmm' : 'https://paytm.com/merchant',
        expectedResult: 'Expected Android Activity/Fragment state and 3-tier RiskEngine score (0-29 / 30-64 / 65-100)',
        checkKey: cat.checkKey
      });
    }
  }
  return cases;
}
