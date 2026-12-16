"""Train an educational Random Forest classifier for UPI URL & Transaction risk scoring."""

from pathlib import Path
import random
import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split

from feature_extractor import extract_transaction_features, extract_url_features

MODEL_DIR = Path(__file__).resolve().parent


def build_synthetic_url_dataset(n_samples: int = 900, seed: int = 42):
    rng = random.Random(seed)
    X, y = [], []

    safe_templates = [
        "https://paytm.com/merchant/checkout?order={i}",
        "https://phonepe.com/business/receipt/{i}",
        "https://npci.org.in/upi/guidelines/{i}",
        "https://shop.freshmart.in/pay?ref={i}",
    ]
    medium_templates = [
        "http://merchant-portal.example.in/pay?order={i}",
        "https://paytm-support-portal.example.com/help/{i}",
        "https://sub1.sub2.sub3.payments.example.org/checkout?token=" + ("a" * 160) + "{i}",
    ]
    high_templates = [
        "http://bit.ly/upi-kyc-reward-claim-{i}",
        "http://192.168.1.{oct}/verify-kyc-refund?otp=1",
        "http://user:pass@xn--paytm-9ve.example.com/urgent-blocked-claim-{i}",
        "http://tinyurl.com/cashback-prize-verify-{i}",
    ]

    for i in range(n_samples):
        bucket = i % 3
        if bucket == 0:
            url = rng.choice(safe_templates).format(i=i)
            label = 0  # LOW
        elif bucket == 1:
            url = rng.choice(medium_templates).format(i=i)
            label = 1  # MEDIUM
        else:
            url = rng.choice(high_templates).format(i=i, oct=(i % 250) + 1)
            label = 2  # HIGH
        X.append(extract_url_features(url))
        y.append(label)

    return np.array(X), np.array(y)


def build_synthetic_tx_dataset(n_samples: int = 900, seed: int = 42):
    rng = random.Random(seed)
    X, y = [], []

    for _ in range(n_samples):
        amount = rng.choice([150, 450, 1200, 8000, 25000, 65000, 95000])
        is_new = rng.random() < 0.45
        unknown = rng.random() < 0.4
        urgent = rng.random() < 0.35
        suspicious = rng.random() < 0.35

        score = (
            (25 if amount >= 50000 else 0)
            + (25 if is_new else 0)
            + (25 if unknown else 0)
            + (30 if urgent else 0)
            + (25 if suspicious else 0)
        )
        label = 2 if score >= 65 else (1 if score >= 30 else 0)
        X.append(extract_transaction_features(amount, is_new, unknown, urgent, suspicious))
        y.append(label)

    return np.array(X), np.array(y)


def train_and_save():
    X_url, y_url = build_synthetic_url_dataset()
    X_tr, X_te, y_tr, y_te = train_test_split(X_url, y_url, test_size=0.2, random_state=42)
    url_clf = RandomForestClassifier(n_estimators=150, max_depth=8, random_state=42)
    url_clf.fit(X_tr, y_tr)
    print("=== URL Random Forest Evaluation ===")
    print(classification_report(y_te, url_clf.predict(X_te), target_names=["LOW", "MEDIUM", "HIGH"]))

    X_tx, y_tx = build_synthetic_tx_dataset()
    X_tx_tr, X_tx_te, y_tx_tr, y_tx_te = train_test_split(X_tx, y_tx, test_size=0.2, random_state=42)
    tx_clf = RandomForestClassifier(n_estimators=150, max_depth=8, random_state=42)
    tx_clf.fit(X_tx_tr, y_tx_tr)
    print("=== Transaction Random Forest Evaluation ===")
    print(classification_report(y_tx_te, tx_clf.predict(X_tx_te), target_names=["LOW", "MEDIUM", "HIGH"]))

    joblib.dump({"url_model": url_clf, "tx_model": tx_clf}, MODEL_DIR / "upi_rf_model.joblib")
    print(f"Saved trained models to {MODEL_DIR / 'upi_rf_model.joblib'}")


if __name__ == "__main__":
    train_and_save()
