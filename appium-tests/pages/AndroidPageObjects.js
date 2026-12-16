export const AndroidPages = {
  SplashActivity: {
    layoutFile: 'activity_splash.xml',
    javaFile: 'SplashActivity.java',
    selectors: []
  },
  LoginActivity: {
    layoutFile: 'activity_login.xml',
    javaFile: 'LoginActivity.java',
    selectors: ['etLoginEmail', 'etLoginPassword', 'tvLoginStatus', 'btnLogin', 'btnForgotPassword', 'btnGoRegister']
  },
  RegisterActivity: {
    layoutFile: 'activity_register.xml',
    javaFile: 'RegisterActivity.java',
    selectors: ['etRegName', 'etRegEmail', 'etRegPassword', 'tvRegError', 'btnRegister', 'btnBackLogin']
  },
  MainActivity: {
    layoutFile: 'activity_main.xml',
    javaFile: 'MainActivity.java',
    selectors: ['fragmentContainer', 'bottomNav']
  },
  HomeFragment: {
    layoutFile: 'fragment_home.xml',
    javaFile: 'HomeFragment.java',
    selectors: ['tvWelcomeUser', 'tvTotalAssessments', 'tvHighRiskCount', 'tvSafeCount', 'tvMediumCount']
  },
  ScannerFragment: {
    layoutFile: 'fragment_scanner.xml',
    javaFile: 'ScannerFragment.java',
    selectors: ['etScanUrl', 'btnScanUrl', 'pbScanning', 'layoutScanResult', 'tvScanLevel', 'tvScanReasons']
  },
  TransactionFragment: {
    layoutFile: 'fragment_transaction.xml',
    javaFile: 'TransactionFragment.java',
    selectors: ['etTxAmount', 'cbNewPayee', 'cbUnknownContact', 'cbUrgentRequest', 'cbSuspiciousRequest', 'btnAssessTx', 'layoutTxResult', 'tvTxLevel', 'tvTxReasons']
  },
  HistoryFragment: {
    layoutFile: 'fragment_history.xml',
    javaFile: 'HistoryFragment.java',
    selectors: ['tvHistoryEmpty', 'rvHistory']
  },
  AwarenessFragment: {
    layoutFile: 'fragment_awareness.xml',
    javaFile: 'AwarenessFragment.java',
    selectors: []
  },
  ProfileFragment: {
    layoutFile: 'fragment_profile.xml',
    javaFile: 'ProfileFragment.java',
    selectors: ['tvProfileName', 'tvProfileEmail', 'tvProfileRole', 'btnLogout']
  }
};
