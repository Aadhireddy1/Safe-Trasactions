package com.campany.safetransaction;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;

import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;

import java.util.List;

public class HomeFragment extends Fragment {

    private TextView tvTotal, tvHigh, tvLow, tvMedium, tvWelcome;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_home, container, false);
        tvWelcome = view.findViewById(R.id.tvWelcomeUser);
        tvTotal = view.findViewById(R.id.tvTotalAssessments);
        tvHigh = view.findViewById(R.id.tvHighRiskCount);
        tvLow = view.findViewById(R.id.tvSafeCount);
        tvMedium = view.findViewById(R.id.tvMediumCount);

        FirebaseUser user = FirebaseAuth.getInstance().getCurrentUser();
        if (user != null && user.getEmail() != null) {
            tvWelcome.setText("Welcome, " + user.getEmail());
        }

        new FirebaseRepository().fetchUserHistory(new FirebaseRepository.Callback<List<AssessmentItem>>() {
            @Override
            public void onSuccess(List<AssessmentItem> data) {
                if (!isAdded()) return;
                int total = data.size();
                int high = 0, med = 0, low = 0;
                for (AssessmentItem item : data) {
                    if ("HIGH".equals(item.riskLevel)) high++;
                    else if ("MEDIUM".equals(item.riskLevel)) med++;
                    else low++;
                }
                tvTotal.setText(String.valueOf(total));
                tvHigh.setText(String.valueOf(high));
                tvMedium.setText(String.valueOf(med));
                tvLow.setText(String.valueOf(low));
            }

            @Override
            public void onError(String message) {
                // Keep 0 counts when offline or rules pending
            }
        });

        Button btnQuickScan = view.findViewById(R.id.btnQuickScan);
        if (btnQuickScan != null) {
            btnQuickScan.setOnClickListener(v -> {
                BottomNavigationView nav = requireActivity().findViewById(R.id.bottomNav);
                if (nav != null) nav.setSelectedItemId(R.id.nav_scanner);
            });
        }

        Button btnQuickTx = view.findViewById(R.id.btnQuickTx);
        if (btnQuickTx != null) {
            btnQuickTx.setOnClickListener(v -> {
                BottomNavigationView nav = requireActivity().findViewById(R.id.bottomNav);
                if (nav != null) nav.setSelectedItemId(R.id.nav_transaction);
            });
        }

        Button btnAwareness = view.findViewById(R.id.btnOpenAwareness);
        if (btnAwareness != null) {
            btnAwareness.setOnClickListener(v -> requireActivity().getSupportFragmentManager()
                    .beginTransaction()
                    .replace(R.id.fragmentContainer, new AwarenessFragment())
                    .addToBackStack(null)
                    .commit());
        }

        return view;
    }
}
