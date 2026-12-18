package com.campany.safetransaction;

import android.content.Context;

import com.google.firebase.Timestamp;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.auth.UserProfileChangeRequest;
import com.google.firebase.firestore.DocumentSnapshot;
import com.google.firebase.firestore.FieldValue;
import com.google.firebase.firestore.FirebaseFirestore;
import com.google.firebase.firestore.ListenerRegistration;
import com.google.firebase.functions.FirebaseFunctions;

import java.util.ArrayList;
import java.util.Collections;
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
    private static String offlinePhone = "";
    private static String offlineNotes = "";

    private final FirebaseAuth auth = FirebaseAuth.getInstance();
    private final FirebaseFirestore db = FirebaseFirestore.getInstance();
    private final FirebaseFunctions functions = FirebaseFunctions.getInstance("asia-south1");

    public static String getOfflineDisplayName() {
        return offlineDisplayName;
    }

    public static String getOfflinePhone() {
        return offlinePhone;
    }

    public static String getOfflineNotes() {
        return offlineNotes;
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
                        profile.put("phone", "");
                        profile.put("notes", "");
                        profile.put("role", "user");
                        profile.put("lastPlatform", "android");
                        profile.put("createdAt", FieldValue.serverTimestamp());
                        profile.put("lastLoginAt", FieldValue.serverTimestamp());
                        db.collection("users").document(user.getUid()).set(profile)
                                .addOnCompleteListener(t -> {
                                    if (onComplete != null) onComplete.run();
                                });
                    } else {
                        Map<String, Object> loginPatch = new HashMap<>();
                        loginPatch.put("email", user.getEmail() != null ? user.getEmail() : "");
                        loginPatch.put("lastPlatform", "android");
                        loginPatch.put("lastLoginAt", FieldValue.serverTimestamp());
                        db.collection("users").document(user.getUid()).update(loginPatch);
                        if (onComplete != null) onComplete.run();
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
        updateUserDetails(newName, null, null, cb);
    }

    public void updateUserDetails(String newName, String phone, String notes, Callback<String> cb) {
        String trimmed = newName == null ? "" : newName.trim();
        if (trimmed.isEmpty()) {
            cb.onError("Enter a valid display name.");
            return;
        }
        String cleanPhone = phone != null ? phone.trim() : "";
        String cleanNotes = notes != null ? notes.trim() : "";

        FirebaseUser user = auth.getCurrentUser();
        if (user == null) {
            offlineDisplayName = trimmed;
            if (phone != null) offlinePhone = cleanPhone;
            if (notes != null) offlineNotes = cleanNotes;
            cb.onSuccess(trimmed);
            return;
        }

        UserProfileChangeRequest req = new UserProfileChangeRequest.Builder()
                .setDisplayName(trimmed)
                .build();
        user.updateProfile(req)
                .addOnSuccessListener(unused -> {
                    Map<String, Object> patch = new HashMap<>();
                    patch.put("displayName", trimmed);
                    if (phone != null) patch.put("phone", cleanPhone);
                    if (notes != null) patch.put("notes", cleanNotes);
                    patch.put("lastPlatform", "android");
                    patch.put("updatedAt", FieldValue.serverTimestamp());

                    db.collection("users").document(user.getUid())
                            .update(patch)
                            .addOnSuccessListener(v -> cb.onSuccess(trimmed))
                            .addOnFailureListener(e -> ensureUserProfile(user, trimmed, () -> cb.onSuccess(trimmed)));
                })
                .addOnFailureListener(e -> cb.onError(e.getMessage() != null ? e.getMessage() : "Unable to update user details."));
    }

    public void analyzeUrl(String rawUrl, Callback<RiskEngine.AssessmentResult> cb) {
        analyzeUrl(rawUrl, "", true, cb);
    }

    public void analyzeUrl(String rawUrl, boolean autoSync, Callback<RiskEngine.AssessmentResult> cb) {
        analyzeUrl(rawUrl, "", autoSync, cb);
    }

    public void analyzeUrl(String rawUrl, String notes, boolean autoSync, Callback<RiskEngine.AssessmentResult> cb) {
        RiskEngine.AssessmentResult local = RiskEngine.assessUrl(rawUrl);
        String cleanNotes = notes == null ? "" : notes.trim();
        FirebaseUser user = auth.getCurrentUser();

        if (user == null || !autoSync) {
            local.syncedToCloud = false;
            local.syncStatusMessage = user == null ? "Saved locally (Sign in to sync)" : "Cloud auto-sync disabled in Settings";
            OFFLINE_HISTORY.add(0, new AssessmentItem(
                    "offline_" + System.currentTimeMillis(), "URL", rawUrl, cleanNotes,
                    "android", "local", local.score, local.level, local.reasons, System.currentTimeMillis()));
            cb.onSuccess(local);
            return;
        }

        saveAssessment(user, "URL", rawUrl, cleanNotes, RiskEngine.getRecommendation(local.level), local, cb);
    }

    public void analyzeTransaction(
            double amount,
            boolean isNewPayee,
            boolean unknownContact,
            boolean urgentRequest,
            boolean suspiciousRequest,
            Callback<RiskEngine.AssessmentResult> cb
    ) {
        analyzeTransaction(amount, "", "", isNewPayee, unknownContact, urgentRequest, suspiciousRequest, true, cb);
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
        analyzeTransaction(amount, payeeVpa, "", isNewPayee, unknownContact, urgentRequest, suspiciousRequest, autoSync, cb);
    }

    public void analyzeTransaction(
            double amount,
            String payeeVpa,
            String notes,
            boolean isNewPayee,
            boolean unknownContact,
            boolean urgentRequest,
            boolean suspiciousRequest,
            boolean autoSync,
            Callback<RiskEngine.AssessmentResult> cb
    ) {
        String cleanVpa = payeeVpa == null ? "" : payeeVpa.trim();
        String cleanNotes = notes == null ? "" : notes.trim();
        String summary = cleanVpa.isEmpty()
                ? "Rs " + Math.round(amount)
                : "Rs " + Math.round(amount) + " • " + cleanVpa;

        RiskEngine.AssessmentResult local = RiskEngine.assessTransaction(
                amount, cleanVpa, isNewPayee, unknownContact, urgentRequest, suspiciousRequest
        );
        FirebaseUser user = auth.getCurrentUser();

        if (user == null || !autoSync) {
            local.syncedToCloud = false;
            local.syncStatusMessage = user == null ? "Saved locally (Sign in to sync)" : "Cloud auto-sync disabled in Settings";
            OFFLINE_HISTORY.add(0, new AssessmentItem(
                    "offline_" + System.currentTimeMillis(), "TRANSACTION", summary, cleanNotes,
                    "android", "local", local.score, local.level, local.reasons, System.currentTimeMillis()));
            cb.onSuccess(local);
            return;
        }

        saveAssessment(user, "TRANSACTION", summary, cleanNotes, RiskEngine.getRecommendation(local.level), local, cb);
    }

    private void saveAssessment(
            FirebaseUser user,
            String type,
            String summary,
            String notes,
            String recommendation,
            RiskEngine.AssessmentResult res,
            Callback<RiskEngine.AssessmentResult> cb
    ) {
        Map<String, Object> doc = new HashMap<>();
        doc.put("uid", user.getUid());
        doc.put("userEmail", user.getEmail() != null ? user.getEmail() : "");
        doc.put("platform", "android");
        doc.put("type", type);
        doc.put("inputSummary", summary);
        doc.put("notes", notes);
        doc.put("riskScore", res.score);
        doc.put("riskLevel", res.level);
        doc.put("reasons", res.reasons);
        doc.put("recommendedAction", recommendation);
        doc.put("createdAt", FieldValue.serverTimestamp());

        db.collection("assessments").add(doc)
                .addOnSuccessListener(ref -> {
                    res.syncedToCloud = true;
                    res.syncStatusMessage = "Saved to Firestore (Synced Web + Android)";
                    cb.onSuccess(res);
                })
                .addOnFailureListener(e -> {
                    res.syncedToCloud = false;
                    res.syncStatusMessage = "Saved locally (" + (e.getMessage() != null ? e.getMessage() : "Firestore error") + ")";
                    OFFLINE_HISTORY.add(0, new AssessmentItem(
                            "offline_" + System.currentTimeMillis(), type, summary, notes,
                            "android", "local", res.score, res.level, res.reasons, System.currentTimeMillis()));
                    cb.onSuccess(res);
                });
    }

    @SuppressWarnings("unchecked")
    private List<AssessmentItem> mapAndSort(List<DocumentSnapshot> docs) {
        List<AssessmentItem> list = new ArrayList<>();
        for (DocumentSnapshot d : docs) {
            String type = d.getString("type");
            String summary = d.getString("inputSummary");
            String notes = d.getString("notes");
            String platform = d.getString("platform");
            Long score = d.getLong("riskScore");
            String level = d.getString("riskLevel");
            List<String> reasons = (List<String>) d.get("reasons");
            Timestamp ts = d.getTimestamp("createdAt");
            long millis = ts != null ? ts.toDate().getTime() : System.currentTimeMillis();
            list.add(new AssessmentItem(
                    d.getId(),
                    type != null ? type : "URL",
                    summary != null ? summary : "",
                    notes != null ? notes : "",
                    platform != null ? platform : "cloud",
                    "firestore",
                    score != null ? score.intValue() : 0,
                    level != null ? level : "LOW",
                    reasons != null ? reasons : new ArrayList<>(),
                    millis
            ));
        }
        Collections.sort(list, (a, b) -> Long.compare(b.timestampMillis, a.timestampMillis));
        return list;
    }

    /**
     * Fetches history querying solely on uid so no composite index is required, sorted descending client-side.
     */
    public void fetchUserHistory(Callback<List<AssessmentItem>> cb) {
        FirebaseUser user = auth.getCurrentUser();
        if (user == null) {
            cb.onSuccess(new ArrayList<>(OFFLINE_HISTORY));
            return;
        }

        db.collection("assessments")
                .whereEqualTo("uid", user.getUid())
                .limit(100)
                .get()
                .addOnSuccessListener(snapshots -> cb.onSuccess(mapAndSort(snapshots.getDocuments())))
                .addOnFailureListener(e -> cb.onError(e.getMessage() != null ? e.getMessage() : "Unable to load history"));
    }

    /**
     * Real-time Firestore listener so records added on Web appear automatically on Android when signed in with the same email.
     */
    public ListenerRegistration listenToUserHistory(Callback<List<AssessmentItem>> cb) {
        FirebaseUser user = auth.getCurrentUser();
        if (user == null) {
            cb.onSuccess(new ArrayList<>(OFFLINE_HISTORY));
            return null;
        }

        return db.collection("assessments")
                .whereEqualTo("uid", user.getUid())
                .limit(100)
                .addSnapshotListener((snapshots, error) -> {
                    if (error != null) {
                        cb.onError(error.getMessage() != null ? error.getMessage() : "Realtime sync error");
                        return;
                    }
                    if (snapshots != null) {
                        cb.onSuccess(mapAndSort(snapshots.getDocuments()));
                    }
                });
    }
}
