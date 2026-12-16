# System Architecture — UPI Security Assessment System

## Overview
The **UPI Security Assessment System** provides a unified platform across **Web (React.js + Vite + Tailwind CSS + Recharts)** and **Mobile (Native Java Android Studio)** connected to a shared **Firebase backend** (`safe-trasactions`), alongside a modular **Python Random Forest** engine for future ML scoring upgrades.

## Folder Structure
- `web/` — React.js + Vite + Tailwind CSS + Recharts + Lucide Icons responsive web application (`LandingPage`, `AuthPage`, `DashboardPage`, `UrlScannerPage`, `TransactionRiskPage`, `HistoryPage`, `AwarenessPage`, `ProfilePage`, `AdminDashboardPage`).
- `android/` — Native Java Android Studio project (`com.campany.safetransaction`) with XML layouts and Firebase Android SDK (`SplashActivity`, `LoginActivity`, `RegisterActivity`, `MainActivity`, and 6 Fragments).
- `functions/` — TypeScript Firebase Cloud Functions (`analyzeUrl`, `analyzeUpiArtifact`, `analyzeTransaction`, `getAdminStats`) deployed to `asia-south1`.
- `ml-model/` — Python `scikit-learn` Random Forest pipeline (`feature_extractor.py`, `train_random_forest.py`, `predict_api.py`).
- `firebase/` — Security rules (`firestore.rules`, `storage.rules`), composite indexes (`firestore.indexes.json`), and Firebase CLI configuration.
- `documentation/` — Setup, database schema, testing guide, and architecture docs.
- `backend/` & `app/` — Local Express API (`http://localhost:4000`) and React Native cross-platform prototype.

## Risk Classification Thresholds (Prototype Rules)
- **0–29 (LOW):** No basic warning pattern was detected. Still verify recipient inside the official UPI app.
- **30–64 (MEDIUM):** Verify domain, payee name, and VPA before proceeding.
- **65–100 (HIGH):** Stop and independently verify the request. Do not enter your UPI PIN or OTP.

> **Disclaimer:** Educational risk assessment tool only — not a live banking fraud detection service. Never enter real UPI PINs, OTPs, CVVs, or banking passwords.
