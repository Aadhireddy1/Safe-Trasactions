const path = require('path');

const config = {
  port: Number(process.env.PORT) || 4000,
  host: process.env.HOST || undefined,
  dataMode: process.env.DATA_MODE || 'hybrid', // 'local' | 'hybrid' | 'firebase'
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || 'safe-trasactions',
  firebaseConfig: {
    apiKey: process.env.FIREBASE_API_KEY || 'AIzaSyA2oHU12w03h0pQQkCf0tF9aUYZBcAPIYo',
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || 'safe-trasactions.firebaseapp.com',
    projectId: process.env.FIREBASE_PROJECT_ID || 'safe-trasactions',
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || 'safe-trasactions.firebasestorage.app',
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '375785971303',
    appId: process.env.FIREBASE_APP_ID || '1:375785971303:web:cb0fd646890c06d725fec2',
    measurementId: process.env.FIREBASE_MEASUREMENT_ID || 'G-69BHM15EWX'
  },
  androidPackageName: 'com.campany.safetransaction',
  dataFile: process.env.DATA_FILE || path.join(__dirname, '..', '..', 'data', 'store.json'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  projectMeta: {
    title: 'Security Assessment of UPI-Based Payment Ecosystem',
    institution: 'SIMATS Engineering — Tech Star Summit 2026',
    studentName: 'A. Aadi Kesava Reddy',
    projectGuide: 'Dr. Anitha',
    registerNumber: '192365072',
    methodologyStages: [
      'UPI-enabled smartphones and banking applications',
      'Internet connection and secure payment gateway',
      'Encryption and authentication mechanisms for data protection',
      'Collecting data related to UPI transactions and security threats',
      'Analyzing common cyber attacks such as phishing and OTP fraud',
      'Suggesting security improvements to enhance user safety'
    ]
  }
};

module.exports = config;
