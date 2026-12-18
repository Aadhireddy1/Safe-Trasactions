package com.campany.safetransaction;

import android.content.res.ColorStateList;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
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

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;

public class ScannerFragment extends Fragment {

    private EditText etUrl, etNotes;
    private ProgressBar pb, pbMeter;
    private LinearLayout layoutResult, layoutEmpty;
    private TextView tvLevel, tvReasons, tvScoreValue, tvRecommendation, tvQrPickLabel, tvSyncStatus;
    private ActivityResultLauncher<String> qrPickerLauncher;

    @Override
    public void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        qrPickerLauncher = registerForActivityResult(new ActivityResultContracts.GetContent(), uri -> {
            if (uri == null || !isAdded()) return;
            String fileName = resolveFileName(uri);
            if (tvQrPickLabel != null) {
                tvQrPickLabel.setText("QR Selected: " + fileName);
            }
            if (etUrl != null && etUrl.getText().toString().trim().isEmpty()) {
                String lower = fileName.toLowerCase();
                if (lower.contains("kyc") || lower.contains("reward") || lower.contains("refund") || lower.contains("scam")) {
                    etUrl.setText("http://upi-kyc-reward.bit.ly/claim?pa=helpdesk@paytmm&am=4999");
                } else {
                    etUrl.setText("upi://pay?pa=merchant@okicici&pn=" + fileName.replaceAll("[^a-zA-Z0-9]", "") + "&am=0");
                }
            }
            runScan();
        });
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_scanner, container, false);
        etUrl = view.findViewById(R.id.etScanUrl);
        etNotes = view.findViewById(R.id.etScanNotes);
        pb = view.findViewById(R.id.pbScanning);
        pbMeter = view.findViewById(R.id.pbScanMeter);
        layoutResult = view.findViewById(R.id.layoutScanResult);
        layoutEmpty = view.findViewById(R.id.layoutScanEmpty);
        tvLevel = view.findViewById(R.id.tvScanLevel);
        tvScoreValue = view.findViewById(R.id.tvScanScoreValue);
        tvRecommendation = view.findViewById(R.id.tvScanRecommendation);
        tvReasons = view.findViewById(R.id.tvScanReasons);
        tvQrPickLabel = view.findViewById(R.id.tvQrPickLabel);
        tvSyncStatus = view.findViewById(R.id.tvScanSyncStatus);
        Button btnScan = view.findViewById(R.id.btnScanUrl);
        View btnPickQrImage = view.findViewById(R.id.btnPickQrImage);

        btnScan.setOnClickListener(v -> runScan());

        if (btnPickQrImage != null) {
            btnPickQrImage.setOnClickListener(v -> qrPickerLauncher.launch("image/*"));
        }

        Button btnSafePreset = view.findViewById(R.id.btnPresetSafeUrl);
        if (btnSafePreset != null) {
            btnSafePreset.setOnClickListener(v -> {
                etUrl.setText("upi://pay?pa=freshmart@okicici&pn=FreshMart&am=450&tn=Groceries");
                runScan();
            });
        }

        Button btnPhishPreset = view.findViewById(R.id.btnPresetPhishUrl);
        if (btnPhishPreset != null) {
            btnPhishPreset.setOnClickListener(v -> {
                etUrl.setText("http://upi-kyc-reward.bit.ly/claim?pa=helpdesk@paytmm&am=4999");
                runScan();
            });
        }

        Button btnCredsPreset = view.findViewById(R.id.btnPresetCredsUrl);
        if (btnCredsPreset != null) {
            btnCredsPreset.setOnClickListener(v -> {
                etUrl.setText("https://user:pass@secure.verify.paytm-help.example.com/login");
                runScan();
            });
        }

        ThemeHelper.applyToFragmentRoot(view, requireContext());
        return view;
    }

    private String resolveFileName(Uri uri) {
        String name = "qr_image.png";
        try (Cursor cursor = requireContext().getContentResolver().query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) name = cursor.getString(idx);
            }
        } catch (Exception ignored) {
            if (uri.getLastPathSegment() != null) name = uri.getLastPathSegment();
        }
        return name;
    }

    private void runScan() {
        String raw = etUrl.getText().toString().trim();
        if (TextUtils.isEmpty(raw)) {
            Toast.makeText(getContext(), "Enter a payment URL, UPI URI, phone number, or VPA.", Toast.LENGTH_SHORT).show();
            return;
        }
        String notes = etNotes != null ? etNotes.getText().toString().trim() : "";

        pb.setVisibility(View.VISIBLE);
        layoutResult.setVisibility(View.GONE);
        if (layoutEmpty != null) layoutEmpty.setVisibility(View.GONE);

        boolean autoSync = AppPreferences.isAutoSyncFirebase(requireContext());
        new FirebaseRepository().analyzeUrl(raw, notes, autoSync, new FirebaseRepository.Callback<RiskEngine.AssessmentResult>() {
            @Override
            public void onSuccess(RiskEngine.AssessmentResult res) {
                if (!isAdded()) return;
                pb.setVisibility(View.GONE);
                layoutResult.setVisibility(View.VISIBLE);
                if (layoutEmpty != null) layoutEmpty.setVisibility(View.GONE);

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
                if (tvRecommendation != null) {
                    String rec = RiskEngine.getRecommendation(res.level);
                    if ("STRICT".equals(AppPreferences.getRiskThreshold(requireContext()))
                            && res.score >= 20 && "LOW".equals(res.level)) {
                        rec = "Strict Mode Early Alert (Score " + res.score + "/100 ≥ 20): " + rec;
                    }
                    tvRecommendation.setText(rec);
                }

                StringBuilder sb = new StringBuilder();
                for (String reason : res.reasons) {
                    sb.append("• ").append(reason).append("\n");
                }
                tvReasons.setText(sb.toString().trim());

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
                pb.setVisibility(View.GONE);
                if (layoutEmpty != null) layoutEmpty.setVisibility(View.VISIBLE);
                Toast.makeText(getContext(), message, Toast.LENGTH_LONG).show();
            }
        });
    }
}
