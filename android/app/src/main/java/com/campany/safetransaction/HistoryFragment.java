package com.campany.safetransaction;

import android.content.Intent;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.google.firebase.firestore.ListenerRegistration;

import java.text.DateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class HistoryFragment extends Fragment {

    private RecyclerView rv;
    private TextView tvEmpty, tvCount;
    private EditText etSearch;
    private final List<AssessmentItem> allItems = new ArrayList<>();
    private final List<AssessmentItem> filteredItems = new ArrayList<>();
    private AssessmentAdapter adapter;
    private String activeFilter = "ALL";
    private TextView[] filterChips;
    private ListenerRegistration historyListener;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_history, container, false);
        rv = view.findViewById(R.id.rvHistory);
        tvEmpty = view.findViewById(R.id.tvHistoryEmpty);
        tvCount = view.findViewById(R.id.tvHistoryCount);
        etSearch = view.findViewById(R.id.etHistorySearch);
        rv.setLayoutManager(new LinearLayoutManager(getContext()));
        adapter = new AssessmentAdapter(filteredItems);
        rv.setAdapter(adapter);

        filterChips = new TextView[]{
                view.findViewById(R.id.chipFilterAll),
                view.findViewById(R.id.chipFilterUrl),
                view.findViewById(R.id.chipFilterTx),
                view.findViewById(R.id.chipFilterLow),
                view.findViewById(R.id.chipFilterMed),
                view.findViewById(R.id.chipFilterHigh)
        };
        String[] filterKeys = {"ALL", "URL", "TRANSACTION", "LOW", "MEDIUM", "HIGH"};
        for (int i = 0; i < filterChips.length; i++) {
            final int idx = i;
            if (filterChips[i] != null) {
                filterChips[i].setOnClickListener(v -> {
                    activeFilter = filterKeys[idx];
                    updateChipStyles(idx);
                    applyFilters();
                });
            }
        }

        if (etSearch != null) {
            etSearch.addTextChangedListener(new TextWatcher() {
                @Override
                public void beforeTextChanged(CharSequence s, int start, int count, int after) {}

                @Override
                public void onTextChanged(CharSequence s, int start, int before, int count) {
                    applyFilters();
                }

                @Override
                public void afterTextChanged(Editable s) {}
            });
        }

        Button btnRefresh = view.findViewById(R.id.btnHistoryRefresh);
        if (btnRefresh != null) {
            btnRefresh.setOnClickListener(v -> loadHistoryOnce());
        }

        Button btnExport = view.findViewById(R.id.btnHistoryExport);
        if (btnExport != null) {
            btnExport.setOnClickListener(v -> exportCsv());
        }

        attachLiveListener();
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
                allItems.clear();
                allItems.addAll(data);
                applyFilters();
            }

            @Override
            public void onError(String message) {
                if (!isAdded()) return;
                tvEmpty.setText("Unable to load history: " + message);
                tvEmpty.setVisibility(View.VISIBLE);
            }
        });
    }

    private void loadHistoryOnce() {
        new FirebaseRepository().fetchUserHistory(new FirebaseRepository.Callback<List<AssessmentItem>>() {
            @Override
            public void onSuccess(List<AssessmentItem> data) {
                if (!isAdded()) return;
                allItems.clear();
                allItems.addAll(data);
                applyFilters();
            }

            @Override
            public void onError(String message) {
                if (!isAdded()) return;
                tvEmpty.setText("Unable to load history: " + message);
                tvEmpty.setVisibility(View.VISIBLE);
            }
        });
    }

    private void applyFilters() {
        String query = etSearch != null ? etSearch.getText().toString().trim().toLowerCase(Locale.ROOT) : "";
        filteredItems.clear();
        for (AssessmentItem item : allItems) {
            if ("URL".equals(activeFilter) && !"URL".equals(item.type) && !"UPI_ARTIFACT".equals(item.type)) continue;
            if ("TRANSACTION".equals(activeFilter) && !"TRANSACTION".equals(item.type)) continue;
            if (("LOW".equals(activeFilter) || "MEDIUM".equals(activeFilter) || "HIGH".equals(activeFilter))
                    && !activeFilter.equals(item.riskLevel)) continue;
            if (!query.isEmpty()) {
                boolean hit = item.inputSummary.toLowerCase(Locale.ROOT).contains(query)
                        || item.type.toLowerCase(Locale.ROOT).contains(query)
                        || item.notes.toLowerCase(Locale.ROOT).contains(query)
                        || item.platform.toLowerCase(Locale.ROOT).contains(query);
                if (!hit) {
                    for (String r : item.reasons) {
                        if (r.toLowerCase(Locale.ROOT).contains(query)) {
                            hit = true;
                            break;
                        }
                    }
                }
                if (!hit) continue;
            }
            filteredItems.add(item);
        }

        adapter.notifyDataSetChanged();
        if (tvCount != null) {
            tvCount.setText("Private records under your UID (" + filteredItems.size() + " shown)");
        }
        if (filteredItems.isEmpty()) {
            tvEmpty.setText(allItems.isEmpty()
                    ? "No saved assessments yet. Scan a URL or evaluate a transaction first."
                    : "No matching assessment records found.");
            tvEmpty.setVisibility(View.VISIBLE);
        } else {
            tvEmpty.setVisibility(View.GONE);
        }
    }

    private void updateChipStyles(int selectedIdx) {
        if (filterChips == null) return;
        for (int i = 0; i < filterChips.length; i++) {
            TextView chip = filterChips[i];
            if (chip == null) continue;
            if (i == selectedIdx) {
                chip.setBackgroundResource(R.drawable.bg_chip_selected);
                chip.setTextColor(ContextCompat.getColor(requireContext(), android.R.color.white));
            } else {
                chip.setBackgroundResource(R.drawable.bg_chip_unselected);
                int defaultText = i == 3 ? R.color.risk_low_text : (i == 4 ? R.color.risk_medium_text : (i == 5 ? R.color.risk_high_text : R.color.text_secondary));
                chip.setTextColor(ContextCompat.getColor(requireContext(), defaultText));
            }
        }
    }

    private void exportCsv() {
        if (filteredItems.isEmpty()) {
            Toast.makeText(getContext(), "No assessment rows to export.", Toast.LENGTH_SHORT).show();
            return;
        }
        StringBuilder csv = new StringBuilder("id,date,platform,type,inputSummary,notes,riskScore,riskLevel\n");
        for (AssessmentItem r : filteredItems) {
            String date = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(new Date(r.timestampMillis));
            csv.append(r.id).append(",\"")
                    .append(date).append("\",")
                    .append(r.platform).append(",")
                    .append(r.type).append(",\"")
                    .append(r.inputSummary.replace("\"", "\"\"")).append("\",\"")
                    .append(r.notes.replace("\"", "\"\"")).append("\",")
                    .append(r.riskScore).append(",")
                    .append(r.riskLevel).append("\n");
        }
        Intent sendIntent = new Intent(Intent.ACTION_SEND);
        sendIntent.setType("text/csv");
        sendIntent.putExtra(Intent.EXTRA_SUBJECT, "upi-security-assessment-history.csv");
        sendIntent.putExtra(Intent.EXTRA_TEXT, csv.toString());
        startActivity(Intent.createChooser(sendIntent, "Export CSV Report"));
    }
}
