package com.campany.safetransaction;

import android.content.Context;

import com.google.firebase.Timestamp;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.auth.UserProfileChangeRequest;
import com.google.firebase.firestore.DocumentSnapshot;
import com.google.firebase.firestore.FieldValue;
import com.google.firebase.firestore.FirebaseFirestore;
import com.google.firebase.firestore.Query;
import com.google.firebase.functions.FirebaseFunctions;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class FirebaseRepository {

    public interface Callback<T> {
        void onSuccess(T data);
        void onError(String message);
    }

    private static final List<AssessmentItem> OFFLINE_HISTORY = new ArrayList<>();
    private static String offlineDisplayName = "Evaluation User (Local Mode)";

    private final FirebaseAuth auth = FirebaseAuth.getInstance();
    private final FirebaseFirestore db = FirebaseFirestore.getInstance();
    private final FirebaseFunctions functions = FirebaseFunctions.getInstance("asia-south1");

    public static String getOfflineDisplayName() {
        return offlineDisplayName;
    }

    public static void clearOfflineHistory() {
        OFFLINE_HISTORY.clear();
    }

    public void ensureUserProfile(FirebaseUser user, String displayName) {
        ensureUserProfile(user, displayName, null);
    }

    public void ensureUserProfile(FirebaseUser user, String displayName, Runnable onComplete) {
        if (user == null) {
            if (onComplete != null) onComplete.run();
            return;
        }
        db.collection("users").document(user.getUid()).get()
                .addOnSuccessListener(snap -> {
                    if (!snap.exists()) {
                        Map<String, Object> profile = new HashMap<>();
                        profile.put("uid", user.getUid());
                        profile.put("email", user.getEmail() != null ? user.getEmail() : "");
                        profile.put("displayName", displayName != null && !displayName.isEmpty() ? displayName : "UPI Shield User");
                        profile.put("role", "user");
                        profile.put("createdAt", FieldValue.serverTimestamp());
                        db.collection("users").document(user.getUid()).set(profile)
                                .addOnCompleteListener(t -> {
                                    if (onComplete != null) onComplete.run();
                                });
                    } else if (onComplete != null) {
                        onComplete.run();
                    }
                })
                .addOnFailureListener(e -> {
                    if (onComplete != null) onComplete.run();
                });
    }

    public void syncPreferences(Context ctx) {
        if (ctx == null) return;
        FirebaseUser user = auth.getCurrentUser();
        if (user == null) return;
        db.collection("users").document(user.getUid())
                .update("preferences", AppPreferences.toMap(ctx));
    }

    @SuppressWarnings("unchecked")
    public void pullPreferences(Context ctx, Runnable onApplied) {
        if (ctx == null) return;
        FirebaseUser user = auth.getCurrentUser();
        if (user == null) return;
        db.collection("users").document(user.getUid()).get()
                .addOnSuccessListener(snap -> {
                    if (snap.exists() && snap.get("preferences") instanceof Map) {
                        AppPreferences.applyRemoteMap(ctx, (Map<String, Object>) snap.get("preferences"));
                        if (onApplied != null) onApplied.run();
                    }
                });
    }

    public void updateDisplayName(String newName, Callback<String> cb) {
        String trimmed = newName == null ? "" : newName.trim();
        if (trimmed.isEmpty()) {
            cb.onError("Enter a valid display name.");
            return;
        }
        FirebaseUser user = auth.getCurrentUser();
        if (user == null) {
            offlineDisplayName = trimmed;
            cb.onSuccess(trimmed);
            return;
        }

        UserProfileChangeRequest req = new UserProfileChangeRequest.Builder()
                .setDisplayName(trimmed)
                .build();
        user.updateProfile(req)
                .addOnSuccessListener(unused -> db.collection("users").document(user.getUid())
                        .update("displayName", trimmed)
                        .addOnSuccessListener(v -> cb.onSuccess(trimmed))
                        .addOnFailureListener(e -> cb.onSuccess(trimmed)))
                .addOnFailureListener(e -> cb.onError(e.getMessage() != null ? e.getMessage() : "Unable to update display name."));
    }

    public void analyzeUrl(String rawUrl, Callback<RiskEngine.AssessmentResult> cb) {
        analyzeUrl(rawUrl, true, cb);
    }

    public void analyzeUrl(String rawUrl, boolean autoSync, Callback<RiskEngine.AssessmentResult> cb) {
        FirebaseUser user = auth.getCurrentUser();
        if (user == null || !autoSync) {
            RiskEngine.AssessmentResult local = RiskEngine.assessUrl(rawUrl);
            OFFLINE_HISTORY.add(0, new AssessmentItem("offline_" + System.currentTimeMillis(), "URL", rawUrl, local.score, local.level, local.reasons, System.currentTimeMillis()));
            cb.onSuccess(local);
            return;
        }

        Map<String, Object> data = new HashMap<>();
        data.put("url", rawUrl);

        functions.getHttpsCallable("analyzeUrl")
                .call(data)
                .addOnSuccessListener(result -> {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> body = (Map<String, Object>) result.getData();
                    int score = ((Number) body.get("score")).intValue();
                    String level = String.valueOf(body.get("level"));
                    @SuppressWarnings("unchecked")
                    List<String> reasons = (List<String>) body.get("reasons");
                    cb.onSuccess(new RiskEngine.AssessmentResult(score, level, reasons));
                })
                .addOnFailureListener(err -> {
                    RiskEngine.AssessmentResult local = RiskEngine.assessUrl(rawUrl);
                    saveAssessment(user.getUid(), "URL", rawUrl, local, cb);
                });
    }

    public void analyzeTransaction(
            double amount,
            boolean isNewPayee,
            boolean unknownContact,
            boolean urgentRequest,
            boolean suspiciousRequest,
            Callback<RiskEngine.AssessmentResult> cb
    ) {
        analyzeTransaction(amount, "", isNewPayee, unknownContact, urgentRequest, suspiciousRequest, true, cb);
    }

    public void analyzeTransaction(
            double amount,
            String payeeVpa,
            boolean isNewPayee,
            boolean unknownContact,
            boolean urgentRequest,
            boolean suspiciousRequest,
            Callback<RiskEngine.AssessmentResult> cb
    ) {
        analyzeTransaction(amount, payeeVpa, isNewPayee, unknownContact, urgentRequest, suspiciousRequest, true, cb);
    }

    public void analyzeTransaction(
            double amount,
            String payeeVpa,
            boolean isNewPayee,
            boolean unknownContact,
            boolean urgentRequest,
            boolean suspiciousRequest,
            boolean autoSync,
            Callback<RiskEngine.AssessmentResult> cb
    ) {
        String cleanVpa = payeeVpa == null ? "" : payeeVpa.trim();
        String summary = cleanVpa.isEmpty()
                ? "Demo amount: Rs " + Math.round(amount)
                : "Rs " + Math.round(amount) + " -> " + cleanVpa;

        FirebaseUser user = auth.getCurrentUser();
        if (user == null || !autoSync) {
            RiskEngine.AssessmentResult local = RiskEngine.assessTransaction(
                    amount, cleanVpa, isNewPayee, unknownContact, urgentRequest, suspiciousRequest
            );
            OFFLINE_HISTORY.add(0, new AssessmentItem("offline_" + System.currentTimeMillis(), "TRANSACTION", summary, local.score, local.level, local.reasons, System.currentTimeMillis()));
            cb.onSuccess(local);
            return;
        }

        Map<String, Object> payload = new HashMap<>();
        payload.put("amount", amount);
        if (!cleanVpa.isEmpty()) payload.put("payeeVpa", cleanVpa);
        payload.put("isNewPayee", isNewPayee);
        payload.put("unknownContact", unknownContact);
        payload.put("urgentRequest", urgentRequest);
        payload.put("suspiciousRequest", suspiciousRequest);

        functions.getHttpsCallable("analyzeTransaction")
                .call(payload)
                .addOnSuccessListener(result -> {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> body = (Map<String, Object>) result.getData();
                    int score = ((Number) body.get("score")).intValue();
                    String level = String.valueOf(body.get("level"));
                    @SuppressWarnings("unchecked")
                    List<String> reasons = (List<String>) body.get("reasons");
                    cb.onSuccess(new RiskEngine.AssessmentResult(score, level, reasons));
                })
                .addOnFailureListener(err -> {
                    RiskEngine.AssessmentResult local = RiskEngine.assessTransaction(
                            amount, cleanVpa, isNewPayee, unknownContact, urgentRequest, suspiciousRequest
                    );
                    saveAssessment(user.getUid(), "TRANSACTION", summary, local, cb);
                });
    }

    private void saveAssessment(
            String uid,
            String type,
            String summary,
            RiskEngine.AssessmentResult res,
            Callback<RiskEngine.AssessmentResult> cb
    ) {
        Map<String, Object> doc = new HashMap<>();
        doc.put("uid", uid);
        doc.put("type", type);
        doc.put("inputSummary", summary);
        doc.put("riskScore", res.score);
        doc.put("riskLevel", res.level);
        doc.put("reasons", res.reasons);
        doc.put("createdAt", FieldValue.serverTimestamp());

        db.collection("assessments").add(doc)
                .addOnSuccessListener(ref -> cb.onSuccess(res))
                .addOnFailureListener(e -> cb.onSuccess(res));
    }

    public void fetchUserHistory(Callback<List<AssessmentItem>> cb) {
        FirebaseUser user = auth.getCurrentUser();
        if (user == null) {
            cb.onSuccess(new ArrayList<>(OFFLINE_HISTORY));
            return;
        }

        db.collection("assessments")
                .whereEqualTo("uid", user.getUid())
                .orderBy("createdAt", Query.Direction.DESCENDING)
                .limit(50)
                .get()
                .addOnSuccessListener(snapshots -> {
                    List<AssessmentItem> list = new ArrayList<>();
                    for (DocumentSnapshot d : snapshots.getDocuments()) {
                        String type = d.getString("type");
                        String summary = d.getString("inputSummary");
                        Long score = d.getLong("riskScore");
                        String level = d.getString("riskLevel");
                        @SuppressWarnings("unchecked")
                        List<String> reasons = (List<String>) d.get("reasons");
                        Timestamp ts = d.getTimestamp("createdAt");
                        long millis = ts != null ? ts.toDate().getTime() : System.currentTimeMillis();
                        list.add(new AssessmentItem(
                                d.getId(),
                                type != null ? type : "URL",
                                summary != null ? summary : "",
                                score != null ? score.intValue() : 0,
                                level != null ? level : "LOW",
                                reasons != null ? reasons : new ArrayList<>(),
                                millis
                        ));
                    }
                    cb.onSuccess(list);
                })
                .addOnFailureListener(e -> cb.onError(e.getMessage() != null ? e.getMessage() : "Unable to load history"));
    }
}
