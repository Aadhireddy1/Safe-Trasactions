package com.campany.safetransaction;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import java.util.List;

public class HistoryFragment extends Fragment {

    private RecyclerView rv;
    private TextView tvEmpty;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_history, container, false);
        rv = view.findViewById(R.id.rvHistory);
        tvEmpty = view.findViewById(R.id.tvHistoryEmpty);
        rv.setLayoutManager(new LinearLayoutManager(getContext()));

        new FirebaseRepository().fetchUserHistory(new FirebaseRepository.Callback<List<AssessmentItem>>() {
            @Override
            public void onSuccess(List<AssessmentItem> data) {
                if (!isAdded()) return;
                if (data.isEmpty()) {
                    tvEmpty.setText("No saved assessments yet. Scan a URL or evaluate a transaction first.");
                    tvEmpty.setVisibility(View.VISIBLE);
                } else {
                    tvEmpty.setVisibility(View.GONE);
                    rv.setAdapter(new AssessmentAdapter(data));
                }
            }

            @Override
            public void onError(String message) {
                if (!isAdded()) return;
                tvEmpty.setText("Unable to load history: " + message);
                tvEmpty.setVisibility(View.VISIBLE);
            }
        });

        return view;
    }
}
