package com.campany.safetransaction;

import java.net.URL;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public final class RiskEngine {

    private static final Set<String> KNOWN_PSP_HANDLES = new HashSet<>(Arrays.asList(
            "oksbi", "okicici", "okhdfcbank", "okaxis",
            "ybl", "ibl", "axl",
            "paytm", "ptyes", "ptaxis", "pthdfc", "ptsbi",
            "apl", "rapl", "yapl",
            "upi", "sbi", "icici", "hdfcbank", "axisbank", "kotak",
            "airtel", "jio"
    ));

    private static final Set<String> SHORTENERS = new HashSet<>(Arrays.asList(
            "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "cutt.ly", "rb.gy", "shorturl.at"
    ));

    private static final List<String> SCAM_KEYWORDS = Arrays.asList(
            "kyc", "reward", "cashback", "prize", "lottery", "winner", "refund",
            "claim", "verify", "suspend", "blocked", "urgent", "otp", "pin",
            "support-desk", "customer-care"
    );

    private RiskEngine() {}

    public static String classify(int score) {
        if (score >= 65) return "HIGH";
        if (score >= 30) return "MEDIUM";
        return "LOW";
    }

    public static String getRecommendation(String level) {
        if ("HIGH".equals(level)) {
            return "Stop and independently verify the request. Do not enter your UPI PIN, OTP, or open unverified payment links.";
        }
        if ("MEDIUM".equals(level)) {
            return "Verify the request before proceeding. Double-check the exact domain, payee name, and VPA inside your official UPI app.";
        }
        return "No basic warning pattern was detected. Still confirm the registered beneficiary name in your UPI app before authorizing.";
    }

    public static List<String> getRecommendedActions(String level) {
        if ("HIGH".equals(level)) {
            return Arrays.asList(
                    "Stop the transaction immediately and do NOT enter your UPI PIN.",
                    "Independently verify the recipient using a known official phone number.",
                    "Never share OTPs or install remote screen-sharing applications."
            );
        }
        if ("MEDIUM".equals(level)) {
            return Arrays.asList(
                    "Verify the registered bank beneficiary name displayed inside your official UPI app.",
                    "Confirm via direct call before sending funds to a new contact.",
                    "Check that you are sending money, not approving an incoming Collect request."
            );
        }
        return Arrays.asList(
                "Confirm the merchant or contact name and exact amount before authorizing.",
                "Only authorize transactions using your official bank/UPI application."
        );
    }

    public static AssessmentResult assessUrl(String rawInput) {
        int score = 0;
        List<String> reasons = new ArrayList<>();
        String trimmed = rawInput == null ? "" : rawInput.trim();
        String lower = trimmed.toLowerCase(Locale.ROOT);

        if (lower.startsWith("upi://")) {
            if (!lower.contains("pa=")) {
                score += 35;
                reasons.add("UPI payment URI is missing a valid payee VPA (pa).");
            } else {
                String afterPa = lower.substring(lower.indexOf("pa=") + 3);
                int amp = afterPa.indexOf('&');
                String pa = amp >= 0 ? afterPa.substring(0, amp) : afterPa;
                if (!pa.contains("@")) {
                    score += 35;
                    reasons.add("Payee VPA parameter is malformed.");
                } else {
                    String psp = pa.substring(pa.indexOf('@') + 1);
                    if (!KNOWN_PSP_HANDLES.contains(psp)) {
                        score += 22;
                        reasons.add("PSP handle \"@" + psp + "\" is not in the standard verified NPCI handle list.");
                    }
                }
            }
            if (lower.contains("mode=04") || lower.contains("collect") || lower.contains("refund") || lower.contains("cashback")) {
                score += 35;
                reasons.add("UPI URI includes collect or refund-lure language. Approving a UPI request debits money.");
            }
            for (String kw : SCAM_KEYWORDS) {
                if (lower.contains(kw)) {
                    score += 18;
                    reasons.add("Contains suspicious payment-lure keyword: " + kw);
                    break;
                }
            }
        } else if (trimmed.contains("@") && !trimmed.contains(" ") && !lower.startsWith("http://") && !lower.startsWith("https://")) {
            int atIdx = lower.indexOf('@');
            String local = atIdx > 0 ? lower.substring(0, atIdx) : "";
            String psp = atIdx + 1 < lower.length() ? lower.substring(atIdx + 1) : "";
            if (psp.isEmpty() || !KNOWN_PSP_HANDLES.contains(psp)) {
                score += 22;
                reasons.add("PSP handle \"@" + psp + "\" is not in the standard verified NPCI handle list.");
            }
            for (String kw : SCAM_KEYWORDS) {
                if (local.contains(kw)) {
                    score += 20;
                    reasons.add("Payee handle contains suspicious social-engineering keyword: " + kw);
                }
            }
        } else if (trimmed.replaceAll("[\\s\\-+]", "").matches("^(91)?[6-9]\\d{9}$")) {
            score += 20;
            reasons.add("Direct phone number transfer requires confirming registered banking identity inside your official UPI app.");
            reasons.add("Do not rely on unknown helpline numbers or caller claims without independent verification.");
        } else {
            try {
                URL parsed = new URL(trimmed);
                String host = parsed.getHost() == null ? "" : parsed.getHost().toLowerCase(Locale.ROOT);
                if (!"https".equalsIgnoreCase(parsed.getProtocol())) {
                    score += 25;
                    reasons.add("Link does not use encrypted HTTPS transport.");
                }
                if (parsed.getUserInfo() != null && !parsed.getUserInfo().isEmpty()) {
                    score += 35;
                    reasons.add("URL contains embedded user credentials (user:pass@host) often used for spoofing.");
                }
                if (host.matches("\\d{1,3}(\\.\\d{1,3}){3}")) {
                    score += 35;
                    reasons.add("URL points directly to a raw IPv4 address instead of an official bank domain.");
                }
                if (host.contains("xn--")) {
                    score += 30;
                    reasons.add("Hostname uses punycode/IDN encoding, which can disguise lookalike characters.");
                }
                if (host.split("\\.").length > 4) {
                    score += 10;
                    reasons.add("Hostname has an unusually deep subdomain hierarchy.");
                }
                if (SHORTENERS.contains(host)) {
                    score += 25;
                    reasons.add("Uses a shortened URL domain (" + host + ") that hides the true destination.");
                }
                if (host.contains("upi") || host.contains("bank") || host.contains("paytm") || host.contains("phonepe") || host.contains("gpay")) {
                    if (!host.equals("paytm.com") && !host.equals("phonepe.com") && !host.equals("pay.google.com") && !host.equals("npci.org.in")) {
                        score += 10;
                        reasons.add("Domain contains a payment-brand keyword; confirm it is an official domain.");
                    }
                }
                if (trimmed.length() > 180) {
                    score += 10;
                    reasons.add("URL length exceeds 180 characters.");
                }
                for (String kw : SCAM_KEYWORDS) {
                    if (lower.contains(kw)) {
                        score += 15;
                        reasons.add("Contains suspicious keyword: " + kw);
                    }
                }
            } catch (Exception ex) {
                score = 85;
                reasons.add("Input is not a valid HTTPS URL, UPI URI, or VPA format.");
            }
        }

        if (reasons.isEmpty()) {
            reasons.add("No basic warning pattern was detected in the supplied input.");
        }
        int bounded = Math.min(100, Math.max(0, score));
        return new AssessmentResult(bounded, classify(bounded), reasons);
    }

    public static AssessmentResult assessTransaction(
            double amount,
            boolean isNewPayee,
            boolean unknownContact,
            boolean urgentRequest,
            boolean suspiciousRequest
    ) {
        return assessTransaction(amount, "", isNewPayee, unknownContact, urgentRequest, suspiciousRequest);
    }

    public static AssessmentResult assessTransaction(
            double amount,
            String payeeVpa,
            boolean isNewPayee,
            boolean unknownContact,
            boolean urgentRequest,
            boolean suspiciousRequest
    ) {
        int score = 0;
        List<String> reasons = new ArrayList<>();

        if (amount >= 50000) {
            score += 25;
            reasons.add("High transaction amount (Rs " + Math.round(amount) + ") increases potential financial impact.");
        } else if (amount >= 10000) {
            score += 12;
            reasons.add("Elevated transaction amount (Rs " + Math.round(amount) + ") warrants careful beneficiary verification.");
        }
        if (payeeVpa != null && !payeeVpa.trim().isEmpty()) {
            String cleanVpa = payeeVpa.trim().toLowerCase(Locale.ROOT);
            int atIdx = cleanVpa.indexOf('@');
            if (atIdx > 0 && atIdx + 1 < cleanVpa.length()) {
                String psp = cleanVpa.substring(atIdx + 1);
                if (!KNOWN_PSP_HANDLES.contains(psp)) {
                    score += 15;
                    reasons.add("Payee VPA handle \"@" + psp + "\" is not a standard verified PSP handle.");
                }
                for (String kw : SCAM_KEYWORDS) {
                    if (cleanVpa.contains(kw)) {
                        score += 15;
                        reasons.add("Payee VPA includes high-risk keyword: " + kw);
                        break;
                    }
                }
            }
        }
        if (isNewPayee) {
            score += 25;
            reasons.add("Payee is marked as a new recipient with no prior verified payment history.");
        }
        if (unknownContact) {
            score += 25;
            reasons.add("Request originated from an unknown or unverified contact.");
        }
        if (urgentRequest) {
            score += 30;
            reasons.add("Urgent payment pressure or account-suspension threat was reported.");
        }
        if (suspiciousRequest) {
            score += 25;
            reasons.add("Suspicious collect, cashback, or refund behavior was flagged.");
        }
        if (reasons.isEmpty()) {
            reasons.add("No selected demo risk indicators were triggered for this transaction scenario.");
        }

        int bounded = Math.min(100, Math.max(0, score));
        return new AssessmentResult(bounded, classify(bounded), reasons);
    }

    public static class AssessmentResult {
        public final int score;
        public final String level;
        public final List<String> reasons;
        public boolean syncedToCloud = false;
        public String syncStatusMessage = "";

        public AssessmentResult(int score, String level, List<String> reasons) {
            this.score = score;
            this.level = level;
            this.reasons = reasons;
        }
    }
}
