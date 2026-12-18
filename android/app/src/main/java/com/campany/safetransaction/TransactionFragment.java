package com.campany.safetransaction;

import android.content.res.ColorStateList;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;

public class TransactionFragment extends Fragment {

    private EditText etAmount, etPayeeVpa, etNotes;
    private CheckBox cbNewPayee, cbUnknown, cbUrgent, cbSuspicious;
    private LinearLayout layoutResult, layoutEmpty;
    private ProgressBar pbMeter;
    private TextView tvLevel, tvReasons, tvScoreValue, tvActions, tvSyncStatus;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_transaction, container, false);
        etAmount = view.findViewById(R.id.etTxAmount);
        etPayeeVpa = view.findViewById(R.id.etTxPayeeVpa);
        etNotes = view.findViewById(R.id.etTxNotes);
        cbNewPayee = view.findViewById(R.id.cbNewPayee);
        cbUnknown = view.findViewById(R.id.cbUnknownContact);
        cbUrgent = view.findViewById(R.id.cbUrgentRequest);
        cbSuspicious = view.findViewById(R.id.cbSuspiciousRequest);
        layoutResult = view.findViewById(R.id.layoutTxResult);
        layoutEmpty = view.findViewById(R.id.layoutTxEmpty);
        pbMeter = view.findViewById(R.id.pbTxMeter);
        tvLevel = view.findViewById(R.id.tvTxLevel);
        tvScoreValue = view.findViewById(R.id.tvTxScoreValue);
        tvActions = view.findViewById(R.id.tvTxActions);
        tvReasons = view.findViewById(R.id.tvTxReasons);
        tvSyncStatus = view.findViewById(R.id.tvTxSyncStatus);
        Button btnAssess = view.findViewById(R.id.btnAssessTx);

        btnAssess.setOnClickListener(v -> runAssessment());

        Button btnSafeTx = view.findViewById(R.id.btnPresetSafeTx);
        if (btnSafeTx != null) {
            btnSafeTx.setOnClickListener(v -> {
                etAmount.setText("450");
                if (etPayeeVpa != null) etPayeeVpa.setText("freshmart@okicici");
                cbNewPayee.setChecked(false);
                cbUnknown.setChecked(false);
                cbUrgent.setChecked(false);
                cbSuspicious.setChecked(false);
            });
        }

        Button btnScamTx = view.findViewById(R.id.btnPresetScamTx);
        if (btnScamTx != null) {
            btnScamTx.setOnClickListener(v -> {
                etAmount.setText("55000");
                if (etPayeeVpa != null) etPayeeVpa.setText("kyc.support@paytmm");
                cbNewPayee.setChecked(true);
                cbUnknown.setChecked(true);
                cbUrgent.setChecked(true);
                cbSuspicious.setChecked(true);
            });
        }

        ThemeHelper.applyToFragmentRoot(view, requireContext());
        return view;
    }

    private void runAssessment() {
        String amtStr = etAmount.getText().toString().trim();
        if (TextUtils.isEmpty(amtStr)) {
            Toast.makeText(getContext(), "Enter a valid positive transaction amount.", Toast.LENGTH_SHORT).show();
            return;
        }
        double amount;
        try {
            amount = Double.parseDouble(amtStr);
            if (amount <= 0) {
                Toast.makeText(getContext(), "Enter a valid positive transaction amount.", Toast.LENGTH_SHORT).show();
                return;
            }
        } catch (NumberFormatException e) {
            Toast.makeText(getContext(), "Enter a valid number.", Toast.LENGTH_SHORT).show();
            return;
        }

        String payeeVpa = etPayeeVpa != null ? etPayeeVpa.getText().toString().trim() : "";
        String notes = etNotes != null ? etNotes.getText().toString().trim() : "";

        boolean autoSync = AppPreferences.isAutoSyncFirebase(requireContext());
        new FirebaseRepository().analyzeTransaction(
                amount,
                payeeVpa,
                notes,
                cbNewPayee.isChecked(),
                cbUnknown.isChecked(),
                cbUrgent.isChecked(),
                cbSuspicious.isChecked(),
                autoSync,
                new FirebaseRepository.Callback<RiskEngine.AssessmentResult>() {
                    @Override
                    public void onSuccess(RiskEngine.AssessmentResult res) {
                        if (!isAdded()) return;
                        if (layoutEmpty != null) layoutEmpty.setVisibility(View.GONE);
                        layoutResult.setVisibility(View.VISIBLE);

                        if (tvScoreValue != null) {
                            tvScoreValue.setText(res.score + " / 100");
                        }
                        tvLevel.setText(res.level + " RISK (" + res.score + "/100)");

                        int colorRes = "HIGH".equals(res.level)
                                ? R.color.risk_high_text
                                : ("MEDIUM".equals(res.level) ? R.color.risk_medium_text : R.color.risk_low_text);
                        int barColorRes = "HIGH".equals(res.level)
                                ? R.color.risk_high
                                : ("MEDIUM".equals(res.level) ? R.color.risk_medium : R.color.risk_low);
                        int bgRes = "HIGH".equals(res.level)
                                ? R.drawable.bg_risk_high
                                : ("MEDIUM".equals(res.level) ? R.drawable.bg_risk_medium : R.drawable.bg_risk_low);

                        tvLevel.setTextColor(ContextCompat.getColor(requireContext(), colorRes));
                        tvLevel.setBackgroundResource(bgRes);

                        if (pbMeter != null) {
                            pbMeter.setProgress(res.score);
                            pbMeter.setProgressTintList(ColorStateList.valueOf(ContextCompat.getColor(requireContext(), barColorRes)));
                        }

                        StringBuilder sb = new StringBuilder();
                        for (String r : res.reasons) {
                            sb.append("• ").append(r).append("\n");
                        }
                        tvReasons.setText(sb.toString().trim());

                        if (tvActions != null) {
                            StringBuilder act = new StringBuilder();
                            if ("STRICT".equals(AppPreferences.getRiskThreshold(requireContext()))
                                    && res.score >= 20 && "LOW".equals(res.level)) {
                                act.append("• Strict Mode Early Alert (Score ").append(res.score).append("/100 ≥ 20): Verify payee details before authorizing.\n");
                            }
                            for (String a : RiskEngine.getRecommendedActions(res.level)) {
                                act.append("• ").append(a).append("\n");
                            }
                            tvActions.setText(act.toString().trim());
                        }

                        if (tvSyncStatus != null) {
                            tvSyncStatus.setText(res.syncStatusMessage.isEmpty()
                                    ? (res.syncedToCloud ? "Saved to Firestore (Synced Web + Android)" : "Saved Locally")
                                    : res.syncStatusMessage);
                            tvSyncStatus.setBackgroundResource(res.syncedToCloud ? R.drawable.bg_risk_low : R.drawable.bg_risk_medium);
                            tvSyncStatus.setTextColor(ContextCompat.getColor(requireContext(),
                                    res.syncedToCloud ? R.color.risk_low_text : R.color.risk_medium_text));
                        }
                    }

                    @Override
                    public void onError(String message) {
                        if (!isAdded()) return;
                        Toast.makeText(getContext(), message, Toast.LENGTH_LONG).show();
                    }
                }
        );
    }
}
