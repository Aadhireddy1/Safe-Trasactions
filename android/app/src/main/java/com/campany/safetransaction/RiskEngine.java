package com.campany.safetransaction;

import java.net.URL;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public final class RiskEngine {

    private static final Set<String> SHORTENERS = new HashSet<>(Arrays.asList(
            "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "cutt.ly"
    ));

    private static final List<String> SCAM_KEYWORDS = Arrays.asList(
            "kyc", "reward", "cashback", "prize", "lottery", "refund",
            "claim", "verify", "suspend", "blocked", "urgent"
    );

    private RiskEngine() {}

    public static String classify(int score) {
        if (score >= 65) return "HIGH";
        if (score >= 30) return "MEDIUM";
        return "LOW";
    }

    public static AssessmentResult assessUrl(String rawInput) {
        int score = 0;
        List<String> reasons = new ArrayList<>();
        String trimmed = rawInput == null ? "" : rawInput.trim();

        if (trimmed.toLowerCase(Locale.ROOT).startsWith("upi://")) {
            if (!trimmed.toLowerCase(Locale.ROOT).contains("pa=")) {
                score += 35;
                reasons.add("UPI URI is missing payee VPA parameter.");
            }
            for (String kw : SCAM_KEYWORDS) {
                if (trimmed.toLowerCase(Locale.ROOT).contains(kw)) {
                    score += 20;
                    reasons.add("Contains suspicious payment-lure keyword: " + kw);
                    break;
                }
            }
        } else {
            try {
                URL parsed = new URL(trimmed);
                String host = parsed.getHost() == null ? "" : parsed.getHost().toLowerCase(Locale.ROOT);
                if (!"https".equalsIgnoreCase(parsed.getProtocol())) {
                    score += 25;
                    reasons.add("Link does not use encrypted HTTPS.");
                }
                if (parsed.getUserInfo() != null && !parsed.getUserInfo().isEmpty()) {
                    score += 35;
                    reasons.add("URL contains embedded user credentials.");
                }
                if (host.matches("\\d{1,3}(\\.\\d{1,3}){3}")) {
                    score += 35;
                    reasons.add("URL points directly to a raw IP address.");
                }
                if (host.contains("xn--")) {
                    score += 30;
                    reasons.add("Hostname uses punycode characters.");
                }
                if (host.split("\\.").length > 4) {
                    score += 10;
                    reasons.add("Hostname has an unusually deep subdomain hierarchy.");
                }
                if (SHORTENERS.contains(host)) {
                    score += 25;
                    reasons.add("Uses a shortened URL domain (" + host + ").");
                }
                if (trimmed.length() > 180) {
                    score += 10;
                    reasons.add("URL length exceeds 180 characters.");
                }
                String lower = trimmed.toLowerCase(Locale.ROOT);
                for (String kw : SCAM_KEYWORDS) {
                    if (lower.contains(kw)) {
                        score += 15;
                        reasons.add("Contains suspicious keyword: " + kw);
                    }
                }
            } catch (Exception ex) {
                score = 85;
                reasons.add("Input is not a valid HTTPS URL or UPI URI.");
            }
        }

        if (reasons.isEmpty()) {
            reasons.add("No basic warning pattern was detected. Still verify recipient inside your official UPI app.");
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
        int score = 0;
        List<String> reasons = new ArrayList<>();

        if (amount >= 50000) {
            score += 25;
            reasons.add("High-value demo transaction amount.");
        }
        if (isNewPayee) {
            score += 25;
            reasons.add("Payee is marked as a new recipient.");
        }
        if (unknownContact) {
            score += 25;
            reasons.add("Request originated from an unknown contact.");
        }
        if (urgentRequest) {
            score += 30;
            reasons.add("Urgent payment pressure was reported.");
        }
        if (suspiciousRequest) {
            score += 25;
            reasons.add("Suspicious collect/refund behavior was flagged.");
        }
        if (reasons.isEmpty()) {
            reasons.add("No selected demo risk indicators were triggered.");
        }

        int bounded = Math.min(100, Math.max(0, score));
        return new AssessmentResult(bounded, classify(bounded), reasons);
    }

    public static class AssessmentResult {
        public final int score;
        public final String level;
        public final List<String> reasons;

        public AssessmentResult(int score, String level, List<String> reasons) {
            this.score = score;
            this.level = level;
            this.reasons = reasons;
        }
    }
}
