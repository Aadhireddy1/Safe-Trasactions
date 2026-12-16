# Security Assessment of UPI-Based Payment Ecosystem (UPI Shield)

**SIMATS Engineering — Tech Star Summit 2026**
- **Student:** A. Aadi Kesava Reddy (Reg. No: `192365072`)
- **Project Guide:** Dr. Anitha

## Project Architecture (No Expo — Shared TypeScript / JavaScript Stack)
- `backend/` — Node.js + Express REST API with UPI URI/Link/VPA phishing scanner, weighted transaction fraud risk engine, dashboard analytics, incident tracker, and awareness modules/quiz.
- `app/` — Shared **React Native CLI (`@react-native-community/cli` + `react-native`)** for **Android** (`com.campany.safetransaction`) and **Vite + `react-native-web`** for **Web** (no Expo), connected to **Firebase** (`safe-trasactions`) via `firebase` JS SDK (Web + Android) and `app/android/app/google-services.json` (Android native Gradle project).

## Firebase Configuration (`safe-trasactions`)
- **Web & JS SDK Config:** `app/src/config/firebaseConfig.ts` + `app/src/services/firebaseService.ts` (Auth, User Profiles `users/{uid}`, Firestore sync for `upi_scans`, `tx_assessments`, `incidents`, `user_checklists`, Cloud Storage evidence uploads under `user-files/{uid}/`, and Web Analytics).
- **Firebase Rules & Config:** `firebase.json`, `firestore.rules`, and `storage.rules` at the workspace root (deployable via `firebase deploy --only firestore:rules,storage`).
- **Android Native Config:** `app/android/app/google-services.json` (`package_name: com.campany.safetransaction`, `mobilesdk_app_id: 1:375785971303:android:507defd1c8daa4c425fec2`) wired with `com.google.gms:google-services` in `app/android/build.gradle` and `app/android/app/build.gradle`.
- **Firebase Console Checklist:**
  1. Enable **Authentication** providers you want (**Email/Password** and/or **Anonymous**).
  2. Create **Cloud Firestore** database and deploy `firestore.rules` (or allow authenticated reads/writes on `users`, `upi_scans`, `tx_assessments`, `incidents`, and `user_checklists`).
  3. Enable **Cloud Storage** and deploy `storage.rules` for incident evidence attachments (`< 5 MB`, images/PDF).

## Running Locally

### 1. Start the Backend API
```powershell
cd backend
npm install
npm test
npm start
```
Backend runs at `http://localhost:4000`.

### 2. Start the Web Frontend (Vite + react-native-web)
```powershell
cd app
npm install
npm run web
```
Web dev server runs at `http://localhost:5173`. Use `npm run build:web` to build `app/dist`.

### 3. Run the Android App (Bare React Native CLI)
Requires JDK 17+ and Android SDK (`ANDROID_HOME`) with an emulator or USB-debugging device connected:
```powershell
cd app
npm start
# In a second terminal:
npm run android
```
Tap **Firebase & API** in the app header to sign in or point a physical Android device to your PC's LAN IP (`http://<LAN-IP>:4000/api`).
