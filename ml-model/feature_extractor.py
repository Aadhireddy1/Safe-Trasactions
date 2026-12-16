import math
import re
from urllib.parse import urlparse

SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly",
    "is.gd", "cutt.ly", "rb.gy", "shorturl.at"
}

SCAM_KEYWORDS = (
    "kyc", "reward", "cashback", "prize", "lottery", "refund",
    "claim", "verify", "suspend", "blocked", "urgent", "otp", "pin"
)

BRAND_KEYWORDS = ("upi", "bank", "paytm", "phonepe", "gpay")


def extract_url_features(raw_url: str) -> list[float]:
    """Extract numeric phishing feature vector from a URL string."""
    url = str(raw_url or "").strip()
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    lower = url.lower()

    is_https = 1.0 if parsed.scheme == "https" else 0.0
    has_creds = 1.0 if (parsed.username or parsed.password) else 0.0
    has_ip = 1.0 if re.fullmatch(r"\d{1,3}(\.\d{1,3}){3}", host) else 0.0
    is_punycode = 1.0 if "xn--" in host else 0.0
    subdomain_depth = float(len(host.split("."))) if host else 0.0
    is_shortener = 1.0 if host in SHORTENERS else 0.0
    brand_hit = 1.0 if any(b in host for b in BRAND_KEYWORDS) else 0.0
    scam_kw_count = float(sum(1 for kw in SCAM_KEYWORDS if kw in lower))
    url_len = float(len(url))

    return [
        is_https,
        has_creds,
        has_ip,
        is_punycode,
        subdomain_depth,
        is_shortener,
        brand_hit,
        scam_kw_count,
        url_len,
    ]


def extract_transaction_features(
    amount: float,
    is_new_payee: bool,
    unknown_contact: bool,
    urgent_request: bool,
    suspicious_request: bool,
) -> list[float]:
    """Extract numeric feature vector for a UPI transaction scenario."""
    amt_log = math.log10(max(1.0, float(amount)))
    return [
        amt_log,
        1.0 if is_new_payee else 0.0,
        1.0 if unknown_contact else 0.0,
        1.0 if urgent_request else 0.0,
        1.0 if suspicious_request else 0.0,
    ]
