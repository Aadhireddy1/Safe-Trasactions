package com.campany.safetransaction;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;

import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.firestore.ListenerRegistration;

import java.util.List;
import java.util.Locale;

public class HomeFragment extends Fragment {

    private TextView tvTotal, tvHigh, tvLow, tvMedium, tvWelcome, tvSyncBadge;
    private TextView tvLegendLow, tvLegendMed, tvLegendHigh;
    private TextView tvBarUrlLabel, tvBarTxLabel, tvRecentEmpty;
    private ProgressBar pbBarUrl, pbBarTx;
    private RiskDistributionChartView donutChart;
    private View layoutChartEmpty, layoutChartContent;
    private LinearLayout layoutRecentItems;
    private ListenerRegistration historyListener;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_home, container, false);
        tvWelcome = view.findViewById(R.id.tvWelcomeUser);
        tvSyncBadge = view.findViewById(R.id.tvHomeSyncBadge);
        tvTotal = view.findViewById(R.id.tvTotalAssessments);
        tvHigh = view.findViewById(R.id.tvHighRiskCount);
        tvLow = view.findViewById(R.id.tvSafeCount);
        tvMedium = view.findViewById(R.id.tvMediumCount);
        tvLegendLow = view.findViewById(R.id.tvLegendLow);
        tvLegendMed = view.findViewById(R.id.tvLegendMed);
        tvLegendHigh = view.findViewById(R.id.tvLegendHigh);
        tvBarUrlLabel = view.findViewById(R.id.tvBarUrlLabel);
        tvBarTxLabel = view.findViewById(R.id.tvBarTxLabel);
        pbBarUrl = view.findViewById(R.id.pbBarUrl);
        pbBarTx = view.findViewById(R.id.pbBarTx);
        donutChart = view.findViewById(R.id.riskDonutChart);
        layoutChartEmpty = view.findViewById(R.id.layoutChartEmpty);
        layoutChartContent = view.findViewById(R.id.layoutChartContent);
        layoutRecentItems = view.findViewById(R.id.layoutRecentItems);
        tvRecentEmpty = view.findViewById(R.id.tvRecentEmpty);

        FirebaseUser user = FirebaseAuth.getInstance().getCurrentUser();
        String welcomeWord = LocaleStrings.getTitle(requireContext(), "welcome");
        if (user != null) {
            String displayName = user.getDisplayName();
            if (displayName != null && !displayName.isEmpty()) {
                tvWelcome.setText(welcomeWord + ", " + displayName);
            } else if (user.getEmail() != null) {
                tvWelcome.setText(welcomeWord + ", " + user.getEmail());
            }
            if (tvSyncBadge != null) {
                String label = user.getEmail() != null ? user.getEmail() : user.getUid();
                tvSyncBadge.setText("Firestore Live Sync: " + label);
                tvSyncBadge.setBackgroundResource(R.drawable.bg_risk_low);
                tvSyncBadge.setTextColor(ContextCompat.getColor(requireContext(), R.color.risk_low_text));
            }
        } else {
            tvWelcome.setText(welcomeWord + ", " + FirebaseRepository.getOfflineDisplayName());
            if (tvSyncBadge != null) {
                tvSyncBadge.setText("Offline Evaluation Mode (Sign in to sync Web + Android)");
            }
        }

        attachLiveListener();

        Button btnRefreshHome = view.findViewById(R.id.btnRefreshHome);
        if (btnRefreshHome != null) {
            btnRefreshHome.setOnClickListener(v -> loadDashboardData());
        }

        View.OnClickListener goScanner = v -> {
            BottomNavigationView nav = requireActivity().findViewById(R.id.bottomNav);
            if (nav != null) nav.setSelectedItemId(R.id.nav_scanner);
        };

        Button btnQuickScan = view.findViewById(R.id.btnQuickScan);
        if (btnQuickScan != null) btnQuickScan.setOnClickListener(goScanner);

        Button btnRunFirstScan = view.findViewById(R.id.btnRunFirstScan);
        if (btnRunFirstScan != null) btnRunFirstScan.setOnClickListener(goScanner);

        Button btnQuickTx = view.findViewById(R.id.btnQuickTx);
        if (btnQuickTx != null) {
            btnQuickTx.setOnClickListener(v -> {
                BottomNavigationView nav = requireActivity().findViewById(R.id.bottomNav);
                if (nav != null) nav.setSelectedItemId(R.id.nav_transaction);
            });
        }

        View btnViewAllHistory = view.findViewById(R.id.btnViewAllHistory);
        if (btnViewAllHistory != null) {
            btnViewAllHistory.setOnClickListener(v -> {
                BottomNavigationView nav = requireActivity().findViewById(R.id.bottomNav);
                if (nav != null) nav.setSelectedItemId(R.id.nav_history);
            });
        }

        Button btnAwareness = view.findViewById(R.id.btnOpenAwareness);
        if (btnAwareness != null) {
            btnAwareness.setOnClickListener(v -> {
                if (getActivity() instanceof MainActivity) {
                    ((MainActivity) getActivity()).openAwareness();
                } else {
                    requireActivity().getSupportFragmentManager()
                            .beginTransaction()
                            .replace(R.id.fragmentContainer, new AwarenessFragment())
                            .addToBackStack(null)
                            .commit();
                }
            });
        }

        ThemeHelper.applyToFragmentRoot(view, requireContext());
        return view;
    }

    @Override
    public void onDestroyView() {
        super.onDestroyView();
        if (historyListener != null) {
            historyListener.remove();
            historyListener = null;
        }
    }

    private void attachLiveListener() {
        if (historyListener != null) {
            historyListener.remove();
            historyListener = null;
        }
        historyListener = new FirebaseRepository().listenToUserHistory(new FirebaseRepository.Callback<List<AssessmentItem>>() {
            @Override
            public void onSuccess(List<AssessmentItem> data) {
                if (!isAdded()) return;
                renderDashboard(data);
            }

            @Override
            public void onError(String message) {
                if (!isAdded()) return;
                if (tvSyncBadge != null && message != null) {
                    tvSyncBadge.setText("Firestore Sync Warning: " + message);
                    tvSyncBadge.setBackgroundResource(R.drawable.bg_risk_medium);
                    tvSyncBadge.setTextColor(ContextCompat.getColor(requireContext(), R.color.risk_medium_text));
                }
            }
        });
    }

    private void loadDashboardData() {
        new FirebaseRepository().fetchUserHistory(new FirebaseRepository.Callback<List<AssessmentItem>>() {
            @Override
            public void onSuccess(List<AssessmentItem> data) {
                if (!isAdded()) return;
                renderDashboard(data);
            }

            @Override
            public void onError(String message) {
                // Keep previous counts cleanly
            }
        });
    }

    private void renderDashboard(List<AssessmentItem> data) {
        int total = data.size();
        int high = 0, med = 0, low = 0, urlCount = 0, txCount = 0;
        for (AssessmentItem item : data) {
            if ("HIGH".equals(item.riskLevel)) high++;
            else if ("MEDIUM".equals(item.riskLevel)) med++;
            else low++;

            if ("TRANSACTION".equals(item.type)) txCount++;
            else urlCount++;
        }

        tvTotal.setText(String.valueOf(total));
        tvHigh.setText(String.valueOf(high));
        tvMedium.setText(String.valueOf(med));
        tvLow.setText(String.valueOf(low));

        if (total == 0) {
            layoutChartEmpty.setVisibility(View.VISIBLE);
            layoutChartContent.setVisibility(View.GONE);
            pbBarUrl.setProgress(0);
            pbBarTx.setProgress(0);
        } else {
            layoutChartEmpty.setVisibility(View.GONE);
            layoutChartContent.setVisibility(View.VISIBLE);
            donutChart.setCounts(low, med, high);
            tvLegendLow.setText("Low Risk (0–29): " + low);
            tvLegendMed.setText("Medium Risk (30–64): " + med);
            tvLegendHigh.setText("High Risk (65–100): " + high);

            pbBarUrl.setProgress(Math.round((urlCount * 100f) / total));
            pbBarTx.setProgress(Math.round((txCount * 100f) / total));
        }

        tvBarUrlLabel.setText("URL / UPI Scans: " + urlCount);
        tvBarTxLabel.setText("Transaction Checks: " + txCount);
        populateRecent(data);
    }

    private void populateRecent(List<AssessmentItem> data) {
        if (layoutRecentItems == null || tvRecentEmpty == null) return;
        layoutRecentItems.removeAllViews();
        if (data.isEmpty()) {
            tvRecentEmpty.setVisibility(View.VISIBLE);
            layoutRecentItems.setVisibility(View.GONE);
            return;
        }
        tvRecentEmpty.setVisibility(View.GONE);
        layoutRecentItems.setVisibility(View.VISIBLE);

        LayoutInflater inflater = LayoutInflater.from(requireContext());
        int limit = Math.min(4, data.size());
        for (int i = 0; i < limit; i++) {
            AssessmentItem item = data.get(i);
            View row = inflater.inflate(R.layout.item_assessment, layoutRecentItems, false);
            TextView tvSummary = row.findViewById(R.id.tvItemSummary);
            TextView tvMeta = row.findViewById(R.id.tvItemMeta);
            TextView tvBadge = row.findViewById(R.id.tvItemBadge);
            View reasonsBox = row.findViewById(R.id.layoutItemReasons);
            if (reasonsBox != null) reasonsBox.setVisibility(View.GONE);

            tvSummary.setText(item.inputSummary);
            String plat = item.platform != null ? item.platform.toUpperCase(Locale.ROOT) : "LOCAL";
            tvMeta.setText(item.type + " • " + plat);
            tvBadge.setText(item.riskLevel + " (" + item.riskScore + ")");

            int colorRes = "HIGH".equals(item.riskLevel)
                    ? R.color.risk_high_text
                    : ("MEDIUM".equals(item.riskLevel) ? R.color.risk_medium_text : R.color.risk_low_text);
            int bgRes = "HIGH".equals(item.riskLevel)
                    ? R.drawable.bg_risk_high
                    : ("MEDIUM".equals(item.riskLevel) ? R.drawable.bg_risk_medium : R.drawable.bg_risk_low);
            tvBadge.setTextColor(ContextCompat.getColor(requireContext(), colorRes));
            tvBadge.setBackgroundResource(bgRes);
            ThemeHelper.applyToFragmentRoot(row, requireContext());
            layoutRecentItems.addView(row);
        }
    }
}
