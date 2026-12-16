# Testing Guide

## 1. Automated Verification Commands

### Backend Risk Engine & API Tests (`backend/`)
```bash
cd backend
npm test
```
Expected: All unit and API tests pass (`classifyRiskLevel` 3-tier `0-29`, `30-64`, `65-100`, URL/VPA/phone/QR checks, transaction risk rules, and hybrid storage).

### Web Production Build (`web/`)
```bash
cd web
npm run build
```
Expected: Zero bundle or JSX syntax errors; emits `web/dist/`.

### Cloud Functions TypeScript Build (`functions/`)
```bash
cd functions
npm run build
```
Expected: Compiles `functions/src/index.ts` cleanly to `functions/lib/index.js`.

## 2. Manual End-to-End Test Checklist
1. **Landing & Auth Gate:** Open Web (`http://localhost:5173/`). Verify Landing Page navigation, **"Get Started"**, Registration (`users/{uid}` created with `role: "user"`), Login, Forgot Password, and Logout.
2. **URL Scanner:** Test:
   - Safe URL (`https://paytm.com/merchant/checkout`) -> **LOW** (0–29).
   - Suspicious link (`http://upi-kyc-reward.bit.ly/claim?pa=helpdesk@paytmm`) -> **HIGH** (65–100) with HTTPS, shortener, and keyword warnings.
   - QR Image Upload (`PNG`/`JPG`).
3. **Transaction Risk Assessment:** Verify high amount (`>= 50000`) + New Payee + Urgent Request yields **HIGH RISK**, and check no UPI PIN or OTP fields exist.
4. **History & Dashboard:** Confirm KPI totals and Recharts Risk Distribution update from real assessments (zero fake counts).
5. **Security & Admin Isolation:** Verify a regular `role: "user"` cannot view `Admin Analytics` or modify their own `role` in Firestore; verify an `admin` account sees total users and platform-wide risk stats.
