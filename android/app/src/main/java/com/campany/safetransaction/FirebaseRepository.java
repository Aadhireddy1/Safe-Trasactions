package com.campany.safetransaction;

import com.google.firebase.Timestamp;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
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

    private final FirebaseAuth auth = FirebaseAuth.getInstance();
    private final FirebaseFirestore db = FirebaseFirestore.getInstance();
    private final FirebaseFunctions functions = FirebaseFunctions.getInstance("asia-south1");

    public void ensureUserProfile(FirebaseUser user, String displayName) {
        if (user == null) return;
        db.collection("users").document(user.getUid()).get().addOnSuccessListener(snap -> {
            if (!snap.exists()) {
                Map<String, Object> profile = new HashMap<>();
                profile.put("uid", user.getUid());
                profile.put("email", user.getEmail() != null ? user.getEmail() : "");
                profile.put("displayName", displayName != null && !displayName.isEmpty() ? displayName : "UPI Shield User");
                profile.put("role", "user");
                profile.put("createdAt", FieldValue.serverTimestamp());
                db.collection("users").document(user.getUid()).set(profile);
            }
        });
    }

    public void analyzeUrl(String rawUrl, Callback<RiskEngine.AssessmentResult> cb) {
        FirebaseUser user = auth.getCurrentUser();
        if (user == null) {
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
                    // Fallback to local modular RiskEngine + direct Firestore save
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
        FirebaseUser user = auth.getCurrentUser();
        if (user == null) {
            RiskEngine.AssessmentResult local = RiskEngine.assessTransaction(
                    amount, isNewPayee, unknownContact, urgentRequest, suspiciousRequest
            );
            OFFLINE_HISTORY.add(0, new AssessmentItem("offline_" + System.currentTimeMillis(), "TRANSACTION", "Demo amount: Rs " + amount, local.score, local.level, local.reasons, System.currentTimeMillis()));
            cb.onSuccess(local);
            return;
        }

        Map<String, Object> payload = new HashMap<>();
        payload.put("amount", amount);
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
                            amount, isNewPayee, unknownContact, urgentRequest, suspiciousRequest
                    );
                    saveAssessment(user.getUid(), "TRANSACTION", "Demo amount: Rs " + amount, local, cb);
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
