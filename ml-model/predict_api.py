"""Flask microservice ready to serve Random Forest predictions for future Cloud Function integration."""

from pathlib import Path
from flask import Flask, jsonify, request
import joblib
import numpy as np

from feature_extractor import extract_transaction_features, extract_url_features

app = Flask(__name__)
MODEL_PATH = Path(__file__).resolve().parent / "upi_rf_model.joblib"
LEVEL_NAMES = ["LOW", "MEDIUM", "HIGH"]


def _load_bundle():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Model bundle not found at {MODEL_PATH}. Run `python train_random_forest.py` first."
        )
    return joblib.load(MODEL_PATH)


@app.get("/health")
def health():
    return jsonify({"status": "ok", "modelLoaded": MODEL_PATH.exists()})


@app.post("/predict/url")
def predict_url():
    data = request.get_json(silent=True) or {}
    raw_url = str(data.get("url", "")).strip()
    if not raw_url:
        return jsonify({"error": "url is required"}), 400

    bundle = _load_bundle()
    features = np.array([extract_url_features(raw_url)])
    probs = bundle["url_model"].predict_proba(features)[0]
    pred_idx = int(np.argmax(probs))
    score = int(round((probs[1] * 48) + (probs[2] * 92)))
    return jsonify({
        "score": max(0, min(100, score)),
        "level": LEVEL_NAMES[pred_idx],
        "probabilities": {LEVEL_NAMES[i]: round(float(probs[i]), 4) for i in range(3)},
    })


@app.post("/predict/transaction")
def predict_transaction():
    data = request.get_json(silent=True) or {}
    amount = float(data.get("amount", 0))
    if amount <= 0:
        return jsonify({"error": "amount must be positive"}), 400

    bundle = _load_bundle()
    features = np.array([
        extract_transaction_features(
            amount=amount,
            is_new_payee=bool(data.get("isNewPayee", False)),
            unknown_contact=bool(data.get("unknownContact", False)),
            urgent_request=bool(data.get("urgentRequest", False)),
            suspicious_request=bool(data.get("suspiciousRequest", False)),
        )
    ])
    probs = bundle["tx_model"].predict_proba(features)[0]
    pred_idx = int(np.argmax(probs))
    score = int(round((probs[1] * 48) + (probs[2] * 92)))
    return jsonify({
        "score": max(0, min(100, score)),
        "level": LEVEL_NAMES[pred_idx],
        "probabilities": {LEVEL_NAMES[i]: round(float(probs[i]), 4) for i in range(3)},
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5050, debug=False)
