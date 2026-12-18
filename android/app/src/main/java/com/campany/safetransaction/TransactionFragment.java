package com.campany.safetransaction;

import android.os.Bundle;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;

public class TransactionFragment extends Fragment {

    private EditText etAmount;
    private CheckBox cbNewPayee, cbUnknown, cbUrgent, cbSuspicious;
    private LinearLayout layoutResult;
    private TextView tvLevel, tvReasons;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_transaction, container, false);
        etAmount = view.findViewById(R.id.etTxAmount);
        cbNewPayee = view.findViewById(R.id.cbNewPayee);
        cbUnknown = view.findViewById(R.id.cbUnknownContact);
        cbUrgent = view.findViewById(R.id.cbUrgentRequest);
        cbSuspicious = view.findViewById(R.id.cbSuspiciousRequest);
        layoutResult = view.findViewById(R.id.layoutTxResult);
        tvLevel = view.findViewById(R.id.tvTxLevel);
        tvReasons = view.findViewById(R.id.tvTxReasons);
        Button btnAssess = view.findViewById(R.id.btnAssessTx);

        btnAssess.setOnClickListener(v -> runAssessment());

        Button btnSafeTx = view.findViewById(R.id.btnPresetSafeTx);
        if (btnSafeTx != null) {
            btnSafeTx.setOnClickListener(v -> {
                etAmount.setText("450");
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
                cbNewPayee.setChecked(true);
                cbUnknown.setChecked(true);
                cbUrgent.setChecked(true);
                cbSuspicious.setChecked(true);
            });
        }

        return view;
    }

    private void runAssessment() {
        String amtStr = etAmount.getText().toString().trim();
        if (TextUtils.isEmpty(amtStr)) {
            Toast.makeText(getContext(), "Enter a demo transaction amount.", Toast.LENGTH_SHORT).show();
            return;
        }
        double amount;
        try {
            amount = Double.parseDouble(amtStr);
        } catch (NumberFormatException e) {
            Toast.makeText(getContext(), "Enter a valid number.", Toast.LENGTH_SHORT).show();
            return;
        }

        new FirebaseRepository().analyzeTransaction(
                amount,
                cbNewPayee.isChecked(),
                cbUnknown.isChecked(),
                cbUrgent.isChecked(),
                cbSuspicious.isChecked(),
                new FirebaseRepository.Callback<RiskEngine.AssessmentResult>() {
                    @Override
                    public void onSuccess(RiskEngine.AssessmentResult res) {
                        if (!isAdded()) return;
                        layoutResult.setVisibility(View.VISIBLE);
                        tvLevel.setText(res.level + " RISK (" + res.score + "/100)");

                        int colorRes = "HIGH".equals(res.level)
                                ? R.color.risk_high
                                : ("MEDIUM".equals(res.level) ? R.color.risk_medium : R.color.risk_low);
                        int bgRes = "HIGH".equals(res.level)
                                ? R.drawable.bg_risk_high
                                : ("MEDIUM".equals(res.level) ? R.drawable.bg_risk_medium : R.drawable.bg_risk_low);
                        tvLevel.setTextColor(ContextCompat.getColor(requireContext(), colorRes));
                        tvLevel.setBackgroundResource(bgRes);

                        StringBuilder sb = new StringBuilder();
                        for (String r : res.reasons) {
                            sb.append("• ").append(r).append("\n");
                        }
                        tvReasons.setText(sb.toString());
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
