# Python Random Forest Fraud Detection Module

This directory provides the machine learning architecture ready to complement or upgrade the prototype's transparent rule-based thresholds (`0-29` Low, `30-64` Medium, `65-100` High).

## Files
- `feature_extractor.py` — Extracts numeric feature vectors for URLs (HTTPS, embedded credentials, raw IP, punycode, subdomain depth, shortener, brand keywords, scam keywords, length) and Transactions (`log10(amount)`, `is_new_payee`, `unknown_contact`, `urgent_request`, `suspicious_request`).
- `train_random_forest.py` — Trains dual `RandomForestClassifier` models and exports `upi_rf_model.joblib`.
- `predict_api.py` — Exposes `/predict/url` and `/predict/transaction` over HTTP for integration with Firebase Cloud Functions (`functions/src/index.ts`) or Cloud Run.

## Setup
```bash
cd ml-model
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python train_random_forest.py
python predict_api.py
```
