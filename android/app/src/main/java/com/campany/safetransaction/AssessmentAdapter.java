package com.campany.safetransaction;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.RecyclerView;

import java.text.DateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public class AssessmentAdapter extends RecyclerView.Adapter<AssessmentAdapter.ViewHolder> {

    private final List<AssessmentItem> items;
    private final Set<String> expandedIds = new HashSet<>();

    public AssessmentAdapter(List<AssessmentItem> items) {
        this.items = items;
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View v = LayoutInflater.from(parent.getContext()).inflate(R.layout.item_assessment, parent, false);
        return new ViewHolder(v);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        AssessmentItem item = items.get(position);
        holder.tvSummary.setText(item.inputSummary);
        holder.tvBadge.setText(item.riskLevel + " (" + item.riskScore + ")");

        int colorRes = "HIGH".equals(item.riskLevel)
                ? R.color.risk_high_text
                : ("MEDIUM".equals(item.riskLevel) ? R.color.risk_medium_text : R.color.risk_low_text);
        int bgRes = "HIGH".equals(item.riskLevel)
                ? R.drawable.bg_risk_high
                : ("MEDIUM".equals(item.riskLevel) ? R.drawable.bg_risk_medium : R.drawable.bg_risk_low);
        holder.tvBadge.setTextColor(ContextCompat.getColor(holder.itemView.getContext(), colorRes));
        holder.tvBadge.setBackgroundResource(bgRes);

        String formattedDate = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT)
                .format(new Date(item.timestampMillis));
        String plat = item.platform != null && !item.platform.isEmpty()
                ? item.platform.toUpperCase(Locale.ROOT)
                : "ANDROID";
        String syncLabel = "firestore".equals(item.source) ? "Cloud Firestore" : "Local";
        holder.tvMeta.setText(item.type + " • " + plat + " • " + formattedDate + " • " + syncLabel);

        StringBuilder sb = new StringBuilder();
        if (item.notes != null && !item.notes.trim().isEmpty()) {
            sb.append("Notes: ").append(item.notes.trim()).append("\n\n");
        }
        for (String r : item.reasons) {
            sb.append("• ").append(r).append("\n");
        }
        holder.tvReasons.setText(sb.toString().trim());

        if (holder.layoutReasons != null) {
            boolean expanded = expandedIds.contains(item.id) || position == 0;
            holder.layoutReasons.setVisibility(expanded ? View.VISIBLE : View.GONE);
            holder.itemView.setOnClickListener(v -> {
                if (expandedIds.contains(item.id)) {
                    expandedIds.remove(item.id);
                    holder.layoutReasons.setVisibility(View.GONE);
                } else {
                    expandedIds.add(item.id);
                    holder.layoutReasons.setVisibility(View.VISIBLE);
                }
            });
        }
        ThemeHelper.applyToFragmentRoot(holder.itemView, holder.itemView.getContext());
    }

    @Override
    public int getItemCount() {
        return items.size();
    }

    static class ViewHolder extends RecyclerView.ViewHolder {
        final TextView tvSummary, tvBadge, tvMeta, tvReasons;
        final LinearLayout layoutReasons;

        ViewHolder(@NonNull View itemView) {
            super(itemView);
            tvSummary = itemView.findViewById(R.id.tvItemSummary);
            tvBadge = itemView.findViewById(R.id.tvItemBadge);
            tvMeta = itemView.findViewById(R.id.tvItemMeta);
            tvReasons = itemView.findViewById(R.id.tvItemReasons);
            layoutReasons = itemView.findViewById(R.id.layoutItemReasons);
        }
    }
}
