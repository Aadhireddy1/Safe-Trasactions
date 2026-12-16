export type LanguageCode = 'en' | 'hi' | 'te' | 'ta';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  regionNote: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', regionNote: 'Default' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', regionNote: 'India' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', regionNote: 'Andhra / Telangana' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', regionNote: 'Tamil Nadu' }
];

export interface TranslationStrings {
  brandTitle: string;
  brandDesc: string;
  modulesGroup: string;
  navDashboard: string;
  navScanner: string;
  navAnalyzer: string;
  navIncidents: string;
  navHistory: string;
  navAwareness: string;
  navSettings: string;
  subDashboard: string;
  subScanner: string;
  subAnalyzer: string;
  subIncidents: string;
  subHistory: string;
  subAwareness: string;
  subSettings: string;
  firebaseAndApi: string;
  closeSettings: string;
  refreshMetrics: string;
  exportReport: string;
  kpiScans: string;
  kpiThreats: string;
  kpiProtection: string;
  kpiHygiene: string;
  analyzeSecurityRisk: string;
  runFraudAssessment: string;
  submitIncidentReport: string;
  checkQuizScore: string;
  settingsThemeTitle: string;
  settingsThemeSub: string;
  settingsLangTitle: string;
  settingsLangSub: string;
  settingsExtraTitle: string;
  settingsExtraSub: string;
  settingsCloudTitle: string;
  settingsCloudSub: string;
  compactModeLabel: string;
  autoSyncLabel: string;
  strictAlertsLabel: string;
  riskThresholdLabel: string;
  resetDefaults: string;
  disclaimer: string;
}

const en: TranslationStrings = {
  brandTitle: 'UPI Shield',
  brandDesc: 'Security Assessment Platform',
  modulesGroup: 'MODULES',
  navDashboard: 'Dashboard',
  navScanner: 'UPI Scanner',
  navAnalyzer: 'Risk Engine',
  navIncidents: 'Incidents',
  navHistory: 'History',
  navAwareness: 'Awareness',
  navSettings: 'Settings',
  subDashboard: 'Ecosystem posture, accuracy benchmarks & threat telemetry',
  subScanner: 'Inspect UPI URIs, QR strings, VPAs & phishing payment links',
  subAnalyzer: 'Behavioral anomaly, MFA & OTP fraud risk assessment',
  subIncidents: 'Threat reporting feed, evidence storage & incident review',
  subHistory: 'Unified scan & transaction assessment logs, filters & JSON/CSV export',
  subAwareness: 'MFA hygiene checklist, defense guides & scam readiness quiz',
  subSettings: 'Themes, language preference, security thresholds & Firebase config',
  firebaseAndApi: 'Firebase & API',
  closeSettings: 'Close Settings',
  refreshMetrics: 'Refresh Metrics',
  exportReport: 'Export Assessment JSON',
  kpiScans: 'UPI Scans',
  kpiThreats: 'Threats Flagged',
  kpiProtection: 'Protection Score',
  kpiHygiene: 'User Hygiene',
  analyzeSecurityRisk: 'Analyze Security Risk',
  runFraudAssessment: 'Run Fraud Assessment',
  submitIncidentReport: 'Submit Incident Report',
  checkQuizScore: 'Check Quiz Score',
  settingsThemeTitle: 'Appearance & Color Theme',
  settingsThemeSub: 'Switch themes instantly across Web and Android views',
  settingsLangTitle: 'Language Preference',
  settingsLangSub: 'Choose your preferred interface language for UPI Shield',
  settingsExtraTitle: 'Security & Workspace Preferences',
  settingsExtraSub: 'Extra controls for layout density, Firebase sync, and risk thresholds',
  settingsCloudTitle: 'Firebase Account, Cloud Sync & API Endpoint',
  settingsCloudSub: 'Manage safe-trasactions authentication, Firestore sync, and backend URL',
  compactModeLabel: 'Compact Card Spacing',
  autoSyncLabel: 'Auto-sync assessments to Cloud Firestore',
  strictAlertsLabel: 'Highlight elevated risk alerts prominently',
  riskThresholdLabel: 'Alert Sensitivity Threshold',
  resetDefaults: 'Reset All Preferences',
  disclaimer: 'Security assessment prototype • Never enter real UPI PINs or OTPs.'
};

const hi: TranslationStrings = {
  brandTitle: 'यूपीआई शील्ड (UPI Shield)',
  brandDesc: 'सुरक्षा मूल्यांकन मंच',
  modulesGroup: 'मॉड्यूल',
  navDashboard: 'डैशबोर्ड',
  navScanner: 'यूपीआई स्कैनर',
  navAnalyzer: 'जोखिम इंजन',
  navIncidents: 'घटनाएँ',
  navHistory: 'इतिहास',
  navAwareness: 'जागरूकता',
  navSettings: 'सेटिंग्स',
  subDashboard: 'सुरक्षा स्थिति, सटीकता तुलना और खतरा टेलीमेट्री',
  subScanner: 'UPI लिंक, QR कोड, VPA और फ़िशिंग जांच',
  subAnalyzer: 'व्यवहार विश्लेषण, MFA और OTP धोखाधड़ी मूल्यांकन',
  subIncidents: 'धोखाधड़ी रिपोर्टिंग, साक्ष्य अपलोड और समीक्षा स्थिति',
  subHistory: 'सहेजे गए स्कैन और लेनदेन मूल्यांकन इतिहास व रिपोर्ट निर्यात',
  subAwareness: 'सुरक्षा चेकलिस्ट, बचाव मार्गदर्शिका और क्विज़',
  subSettings: 'थीम, भाषा प्राथमिकता, सुरक्षा सीमा और फायरबेस सेटिंग्स',
  firebaseAndApi: 'फायरबेस व API',
  closeSettings: 'सेटिंग्स बंद करें',
  refreshMetrics: 'डेटा रीफ़्रेश करें',
  exportReport: 'रिपोर्ट JSON डाउनलोड करें',
  kpiScans: 'यूपीआई स्कैन',
  kpiThreats: 'चिह्नित खतरे',
  kpiProtection: 'सुरक्षा स्कोर',
  kpiHygiene: 'उपयोगकर्ता सुरक्षा',
  analyzeSecurityRisk: 'सुरक्षा जोखिम जांचें',
  runFraudAssessment: 'धोखाधड़ी आकलन चलाएँ',
  submitIncidentReport: 'घटना रिपोर्ट सबमिट करें',
  checkQuizScore: 'क्विज़ स्कोर जांचें',
  settingsThemeTitle: 'रंग और थीम (Appearance & Theme)',
  settingsThemeSub: 'वेब और एंड्रॉइड के लिए तुरंत थीम बदलें',
  settingsLangTitle: 'भाषा प्राथमिकता (Language)',
  settingsLangSub: 'UPI Shield इंटरफ़ेस के लिए अपनी पसंदीदा भाषा चुनें',
  settingsExtraTitle: 'सुरक्षा और कार्यक्षेत्र प्राथमिकताएँ',
  settingsExtraSub: 'लेआउट घनत्व, फायरबेस सिंक और अलर्ट संवेदनशीलता नियंत्रित करें',
  settingsCloudTitle: 'फायरबेस खाता, क्लाउड सिंक और API',
  settingsCloudSub: 'safe-trasactions प्रमाणीकरण, Firestore सिंक और बैकएंड URL प्रबंधित करें',
  compactModeLabel: 'कॉम्पैक्ट कार्ड स्पेसिंग',
  autoSyncLabel: 'Cloud Firestore में स्वतः सिंक करें',
  strictAlertsLabel: 'उच्च-जोखिम अलर्ट को प्रमुखता से दिखाएँ',
  riskThresholdLabel: 'अलर्ट संवेदनशीलता सीमा',
  resetDefaults: 'सभी प्राथमिकताएँ रीसेट करें',
  disclaimer: 'सुरक्षा मूल्यांकन प्रोटोटाइप • कभी भी असली UPI पिन या OTP दर्ज न करें।'
};

const te: TranslationStrings = {
  brandTitle: 'యూపీఐ షీల్డ్ (UPI Shield)',
  brandDesc: 'భద్రతా మూల్యాంకన వేదిక',
  modulesGroup: 'మాడ్యూల్స్',
  navDashboard: 'డ్యాష్‌బోర్డ్',
  navScanner: 'యూపీఐ స్కానర్',
  navAnalyzer: 'రిస్క్ ఇంజిన్',
  navIncidents: 'సంఘటనలు',
  navHistory: 'చరిత్ర',
  navAwareness: 'అవగాహన',
  navSettings: 'సెట్టింగ్స్',
  subDashboard: 'వ్యవస్థ భద్రత, ఖచ్చితత్వం మరియు ముప్పు విశ్లేషణ',
  subScanner: 'UPI లింకులు, QR కోడ్లు, VPA మరియు ఫిషింగ్ తనిఖీ',
  subAnalyzer: 'లావాదేవీ ప్రవర్తన, MFA మరియు OTP మోసాల అంచనా',
  subIncidents: 'సైబర్ మోసాల ఫిర్యాదులు, ఆధారాల అప్‌లోడ్ మరియు సమీక్ష',
  subHistory: 'సేవ్ చేసిన స్కాన్ & లావాదేవీ అంచనా చరిత్ర మరియు రిపోర్ట్ ఎగుమతి',
  subAwareness: 'భద్రతా చెక్‌లిస్ట్, రక్షణ మార్గదర్శకాలు మరియు క్విజ్',
  subSettings: 'థీమ్స్, భాషా ఎంపిక, భద్రతా పరిమితులు మరియు ఫైర్‌బేస్',
  firebaseAndApi: 'ఫైర్‌బేస్ & API',
  closeSettings: 'సెట్టింగ్స్ మూసివేయండి',
  refreshMetrics: 'వివరాలు రిఫ్రెష్ చేయండి',
  exportReport: 'నివేదిక JSON డౌన్‌లోడ్',
  kpiScans: 'యూపీఐ స్కాన్లు',
  kpiThreats: 'గుర్తించిన ముప్పులు',
  kpiProtection: 'రక్షణ స్కోర్',
  kpiHygiene: 'యూజర్ భద్రత',
  analyzeSecurityRisk: 'భద్రతా ప్రమాదాన్ని విశ్లేషించండి',
  runFraudAssessment: 'మోసం అంచనాను అమలు చేయండి',
  submitIncidentReport: 'ఫిర్యాదును సమర్పించండి',
  checkQuizScore: 'క్విజ్ స్కోర్ తనిఖీ చేయండి',
  settingsThemeTitle: 'థీమ్ మరియు రంగులు (Themes)',
  settingsThemeSub: 'వెబ్ మరియు ఆండ్రాయిడ్ కోసం తక్షణమే థీమ్ మార్చండి',
  settingsLangTitle: 'భాషా ప్రాధాన్యత (Language)',
  settingsLangSub: 'UPI Shield కోసం మీకు నచ్చిన భాషను ఎంచుకోండి',
  settingsExtraTitle: 'భద్రత & వర్క్‌స్పేస్ సెట్టింగ్స్',
  settingsExtraSub: 'లేఅవుట్ సాంద్రత, ఫైర్‌బేస్ సింక్ మరియు అలర్ట్ పరిమితులు',
  settingsCloudTitle: 'ఫైర్‌బేస్ ఖాతా, క్లౌడ్ సింక్ & API',
  settingsCloudSub: 'safe-trasactions లాగిన్, Firestore సింక్ మరియు బ్యాకెండ్ URL నిర్వహణ',
  compactModeLabel: 'కాంపాక్ట్ కార్డ్ స్పేసింగ్',
  autoSyncLabel: 'Cloud Firestore కు ఆటో-సింక్ చేయండి',
  strictAlertsLabel: 'అధిక-ప్రమాద హెచ్చరికలను హైలైట్ చేయండి',
  riskThresholdLabel: 'హెచ్చరిక సున్నితత్వ పరిమితి',
  resetDefaults: 'డిఫాల్ట్ సెట్టింగ్స్ పునరుద్ధరించు',
  disclaimer: 'భద్రతా మూల్యాంకన నమూనా • అసలైన UPI PIN లేదా OTP ఎప్పుడూ నమోదు చేయవద్దు.'
};

const ta: TranslationStrings = {
  brandTitle: 'யூபிஐ ஷீல்ட் (UPI Shield)',
  brandDesc: 'பாதுகாப்பு மதிப்பீட்டு தளம்',
  modulesGroup: 'தொகுதிகள்',
  navDashboard: 'டாஷ்போர்டு',
  navScanner: 'UPI ஸ்கேனர்',
  navAnalyzer: 'ஆபத்து இயந்திரம்',
  navIncidents: 'சம்பவங்கள்',
  navHistory: 'வரலாறு',
  navAwareness: 'விழிப்புணர்வு',
  navSettings: 'அமைப்புகள்',
  subDashboard: 'பாதுகாப்பு நிலை, துல்லிய ஒப்பீடு மற்றும் அச்சுறுத்தல் தரவு',
  subScanner: 'UPI இணைப்புகள், QR, VPA மற்றும் ஃபிஷிங் சோதனை',
  subAnalyzer: 'பரிவர்த்தனை நடத்தை, MFA மற்றும் OTP மோசடி மதிப்பீடு',
  subIncidents: 'மோசடி புகார், ஆதாரப் பதிவேற்றம் மற்றும் ஆய்வு நிலை',
  subHistory: 'சேமிக்கப்பட்ட ஸ்கேன் & பரிவர்த்தனை மதிப்பீட்டு வரலாறு மற்றும் அறிக்கை',
  subAwareness: 'பாதுகாப்பு சரிபார்ப்பு பட்டியல், வழிகாட்டி மற்றும் வினாடி வினா',
  subSettings: 'தீம்கள், மொழி விருப்பம், பாதுகாப்பு வரம்பு மற்றும் Firebase',
  firebaseAndApi: 'Firebase & API',
  closeSettings: 'அமைப்புகளை மூடு',
  refreshMetrics: 'தரவைப் புதுப்பி',
  exportReport: 'JSON அறிக்கையைப் பதிவிறக்கு',
  kpiScans: 'UPI ஸ்கேன்கள்',
  kpiThreats: 'கண்டறியப்பட்ட ஆபத்துகள்',
  kpiProtection: 'பாதுகாப்பு மதிப்பெண்',
  kpiHygiene: 'பயனர் பாதுகாப்பு',
  analyzeSecurityRisk: 'பாதுகாப்பு ஆபத்தை ஆய்வு செய்',
  runFraudAssessment: 'மோசடி மதிப்பீட்டை இயக்கு',
  submitIncidentReport: 'புகாரைச் சமர்ப்பி',
  checkQuizScore: 'வினாடி வினா மதிப்பெண் பார்',
  settingsThemeTitle: 'தோற்றம் மற்றும் வண்ணத் தீம்',
  settingsThemeSub: 'வலை மற்றும் ஆண்ட்ராய்டுக்கு தீமை உடனடியாக மாற்றவும்',
  settingsLangTitle: 'மொழி விருப்பம் (Language)',
  settingsLangSub: 'UPI Shield இடைமுகத்திற்கான மொழியைத் தேர்ந்தெடுக்கவும்',
  settingsExtraTitle: 'பாதுகாப்பு & பணிப்பகுதி விருப்பங்கள்',
  settingsExtraSub: 'அடர்த்தி, Firebase ஒத்திசைவு மற்றும் எச்சரிக்கை வரம்புகள்',
  settingsCloudTitle: 'Firebase கணக்கு, Cloud ஒத்திசைவு & API',
  settingsCloudSub: 'safe-trasactions உள்நுழைவு, Firestore மற்றும் API URL அமைப்புகள்',
  compactModeLabel: 'சுருக்கமான அட்டை இடைவெளி',
  autoSyncLabel: 'Cloud Firestore உடன் தானியங்கி ஒத்திசைவு',
  strictAlertsLabel: 'அதிக ஆபத்து எச்சரிக்கைகளை முன்னிலைப்படுத்து',
  riskThresholdLabel: 'எச்சரிக்கை உணர்திறன் வரம்பு',
  resetDefaults: 'அனைத்து அமைப்புகளையும் மீட்டமை',
  disclaimer: 'பாதுகாப்பு மதிப்பீட்டு முன்மாதிரி • உண்மையான UPI PIN அல்லது OTP உள்ளிட வேண்டாம்.'
};

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en,
  hi,
  te,
  ta
};
