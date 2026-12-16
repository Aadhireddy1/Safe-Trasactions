# Setup & Deployment Guide

## 1. Firebase Console Prerequisites (`safe-trasactions`)
1. Open [Firebase Console](https://console.firebase.google.com/) and select project **`safe-trasactions`**.
2. Go to **Authentication -> Sign-in method** and enable **Email/Password** (and optionally **Anonymous**).
3. Go to **Firestore Database** and create the database in `asia-south1` (or your selected region).
4. Go to **Storage** and enable Cloud Storage bucket `safe-trasactions.firebasestorage.app`.
5. Deploy security rules, indexes, and Cloud Functions:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use safe-trasactions
   firebase deploy --only firestore:rules,firestore:indexes,storage,functions
   ```
6. **Granting Admin Role (Securely):** In Firebase Console -> Firestore -> `users/{uid}`, manually update `role` from `"user"` to `"admin"` (or via Firebase Admin SDK).

## 2. Web Application (`web/`)
```bash
cd web
cp .env.example .env   # Already pre-filled with safe-trasactions web keys
npm install
npm run dev            # Opens http://localhost:5173/
npm run build          # Production build into web/dist/
```
To deploy Web to Firebase Hosting or Vercel/Netlify, publish `web/dist/` after `npm run build`.

## 3. Native Java Android Application (`android/`)
1. Install **Android Studio** (with JDK 17+ and Android SDK 35).
2. Open the **`android/`** folder inside Android Studio.
3. Verify `android/app/google-services.json` is present (`com.campany.safetransaction`).
4. Let Gradle sync finish, then click **Run** on an emulator/device or **Build -> Build Bundle(s) / APK(s) -> Build APK(s)** to export the APK.

## 4. Python Random Forest ML Module (`ml-model/`)
```bash
cd ml-model
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python train_random_forest.py
python predict_api.py
```
