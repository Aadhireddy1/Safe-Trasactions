package com.campany.safetransaction;

import android.os.Bundle;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;

public class ScannerFragment extends Fragment {

    private EditText etUrl;
    private ProgressBar pb;
    private LinearLayout layoutResult;
    private TextView tvLevel, tvReasons;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_scanner, container, false);
        etUrl = view.findViewById(R.id.etScanUrl);
        pb = view.findViewById(R.id.pbScanning);
        layoutResult = view.findViewById(R.id.layoutScanResult);
        tvLevel = view.findViewById(R.id.tvScanLevel);
        tvReasons = view.findViewById(R.id.tvScanReasons);
        Button btnScan = view.findViewById(R.id.btnScanUrl);

        btnScan.setOnClickListener(v -> runScan());
        return view;
    }

    private void runScan() {
        String raw = etUrl.getText().toString().trim();
        if (TextUtils.isEmpty(raw)) {
            Toast.makeText(getContext(), "Enter a payment URL or UPI URI.", Toast.LENGTH_SHORT).show();
            return;
        }
        pb.setVisibility(View.VISIBLE);
        layoutResult.setVisibility(View.GONE);

        new FirebaseRepository().analyzeUrl(raw, new FirebaseRepository.Callback<RiskEngine.AssessmentResult>() {
            @Override
            public void onSuccess(RiskEngine.AssessmentResult res) {
                if (!isAdded()) return;
                pb.setVisibility(View.GONE);
                layoutResult.setVisibility(View.VISIBLE);
                tvLevel.setText(res.level + " RISK (" + res.score + "/100)");

                int colorRes = "HIGH".equals(res.level)
                        ? R.color.risk_high
                        : ("MEDIUM".equals(res.level) ? R.color.risk_medium : R.color.risk_low);
                tvLevel.setTextColor(ContextCompat.getColor(requireContext(), colorRes));

                StringBuilder sb = new StringBuilder();
                for (String reason : res.reasons) {
                    sb.append("• ").append(reason).append("\n");
                }
                sb.append("\nEducational assessment only — never enter your UPI PIN or OTP.");
                tvReasons.setText(sb.toString());
            }

            @Override
            public void onError(String message) {
                if (!isAdded()) return;
                pb.setVisibility(View.GONE);
                Toast.makeText(getContext(), message, Toast.LENGTH_LONG).show();
            }
        });
    }
}
