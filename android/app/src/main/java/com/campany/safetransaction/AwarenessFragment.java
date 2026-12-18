package com.campany.safetransaction;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;

public class AwarenessFragment extends Fragment {

    private int q1Choice = -1;
    private int q2Choice = -1;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_awareness, container, false);

        TextView[] q1Opts = {
                view.findViewById(R.id.quiz1Opt0),
                view.findViewById(R.id.quiz1Opt1),
                view.findViewById(R.id.quiz1Opt2)
        };
        TextView[] q2Opts = {
                view.findViewById(R.id.quiz2Opt0),
                view.findViewById(R.id.quiz2Opt1),
                view.findViewById(R.id.quiz2Opt2)
        };
        TextView tvScore = view.findViewById(R.id.tvQuizScore);
        Button btnCheck = view.findViewById(R.id.btnCheckQuiz);

        for (int i = 0; i < q1Opts.length; i++) {
            final int idx = i;
            if (q1Opts[i] != null) {
                q1Opts[i].setOnClickListener(v -> {
                    q1Choice = idx;
                    updateGroup(q1Opts, idx);
                });
            }
        }
        for (int i = 0; i < q2Opts.length; i++) {
            final int idx = i;
            if (q2Opts[i] != null) {
                q2Opts[i].setOnClickListener(v -> {
                    q2Choice = idx;
                    updateGroup(q2Opts, idx);
                });
            }
        }

        if (btnCheck != null && tvScore != null) {
            btnCheck.setOnClickListener(v -> {
                int score = (q1Choice == 0 ? 1 : 0) + (q2Choice == 1 ? 1 : 0);
                tvScore.setText("Score: " + score + " / 2");
                tvScore.setVisibility(View.VISIBLE);
            });
        }

        ThemeHelper.applyToFragmentRoot(view, requireContext());
        return view;
    }

    private void updateGroup(TextView[] opts, int selected) {
        for (int i = 0; i < opts.length; i++) {
            TextView tv = opts[i];
            if (tv == null) continue;
            if (i == selected) {
                tv.setBackgroundResource(R.drawable.bg_chip_selected);
                tv.setTextColor(ContextCompat.getColor(requireContext(), android.R.color.white));
            } else {
                tv.setBackgroundResource(R.drawable.bg_chip_unselected);
                tv.setTextColor(ContextCompat.getColor(requireContext(), R.color.text_secondary));
            }
        }
    }
}
