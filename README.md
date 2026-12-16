# UPI Security Assessment System

**An Intelligent Platform for Detecting and Preventing UPI Payment Fraud**  
Live Web Portal: https://aadhireddy1.github.io/Safe-Trasactions/

## Repository Architecture

| Directory | Purpose | Stack |
|---|---|---|
| `web/` | Responsive Web Application (Landing, Auth, Dashboard, URL Scanner, Transaction Risk, History, Awareness, Profile, Admin) | React 18, Vite, Tailwind CSS, Recharts, Lucide React |
| `android/` | Native Android Application (`com.campany.safetransaction`) | Native Java, XML Layouts, Material Components, Firebase Android SDK |
| `functions/` | Firebase Cloud Functions (`analyzeUrl`, `analyzeUpiArtifact`, `analyzeTransaction`, `getAdminStats`) | TypeScript, Firebase Functions v2 (`asia-south1`) |
| `firebase/` | Security Rules & Firebase Configuration | `firestore.rules`, `storage.rules`, `firebase.json` |
| `backend/` | Local/Hybrid REST API Server & Unit/Security Test Suite | Node.js, Express, `node --test` |
| `security-audit/` | Static & Dynamic Security Validation Suite (420 checks) | Node.js, ExcelJS, JUnit XML |
| `selenium-tests/` | Selenium WebDriver Live Website E2E Framework (460 checks) | Selenium WebDriver, Headless Chrome, Page Object Model |
| `appium-tests/` | Appium UiAutomator2 Android E2E Framework (510 checks) | Appium, WebdriverIO, Page Object Model, ExcelJS, JUnit XML |
| `load-tests/` | k6 Baseline Load Testing Suite (100 Virtual Users) | k6, Node.js Report Generator |
| `scripts/` | CI Master QA Report & GitHub Pages Portal Compiler | Node.js (`buildMasterSummary.mjs`) |

Prototype rule-based risk thresholds (educational assessment only — never enter real UPI PINs or OTPs):
- **0–29:** Low Risk
- **30–64:** Medium Risk
- **65–100:** High Risk

---

## Local Setup & Execution

### 1. Web Application (`web/`)
```bash
cd web
npm ci
npm run dev      # Local dev server (http://localhost:5174)
npm run build    # Production bundle (web/dist/)
```
Configure optional `.env` variables using `web/.env.example` (`VITE_FIREBASE_*` keys for project `safe-trasactions`).

### 2. Backend API & Unit/Security Tests (`backend/`)
```bash
cd backend
npm ci
npm run test:ci  # Runs unit & security tests -> unit-results.json & unit-results.xml
npm start        # Runs Express REST API at http://127.0.0.1:4000
```

### 3. Validation & Security Audit Suite (`security-audit/`)
```bash
cd security-audit
npm ci
npm run audit:run  # Writes reports, Excel workbooks & validation-results.xml to Vulnerability Test Results/
```

### 4. Selenium Live Website E2E (`selenium-tests/`)
```bash
cd selenium-tests
npm ci
BASE_URL=https://aadhireddy1.github.io/Safe-Trasactions/ npm test
```
Outputs Excel, HTML, JSON, JUnit XML (`Test Results/XML/junit-results.xml`), logs, and screenshots.

### 5. Android App & Appium E2E (`android/` + `appium-tests/`)
Build the native debug APK with JDK 17 + Android SDK:
```bash
cd android
./gradlew assembleDebug
```
Run Appium E2E against a running Android Emulator with Appium UiAutomator2 on port `4723`:
```bash
cd appium-tests
npm ci
APPIUM_LIVE=true node runners/runAppiumSuite.js
```

### 6. Baseline 100-VU Load Test (`load-tests/`)
Requires [k6](https://k6.io/) and the local backend running with `DATA_MODE=local`:
```bash
cd backend && DATA_MODE=local node src/server.js &
cd ../load-tests && npm ci
mkdir -p results
k6 run --out json=results/load-results.json k6-load-test.js
node generateK6Report.mjs
```

---

## GitHub Actions CI/CD Workflow (`.github/workflows/ci.yml`)

Triggered automatically on `push` (`main`, `development`), `pull_request` (`main`, `development`), and `workflow_dispatch`:
1. **🧪 Unit Tests — API & Security** (`unit-api-results`)
2. **✅ Validation Tests** (`validation-results`)
3. **🌐 Selenium — Website E2E Tests** (`selenium-results`)
4. **📱 Appium — Android E2E Tests** (`appium-results`)
5. **⚡ Load Testing — Performance (100 VUs)** (`load-results`)
6. **🚀 Deployment Status** (`web-dist-bundle`)
7. **📊 Compile Master Report & Deploy** (`master-qa-site-and-reports`)
8. **🌐 Deploy to GitHub Pages** (deploys web build + historical QA reports only when all required checks pass)
