package com.campany.safetransaction;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.RecyclerView;

import java.text.DateFormat;
import java.util.Date;
import java.util.List;

public class AssessmentAdapter extends RecyclerView.Adapter<AssessmentAdapter.ViewHolder> {

    private final List<AssessmentItem> items;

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
                ? R.color.risk_high
                : ("MEDIUM".equals(item.riskLevel) ? R.color.risk_medium : R.color.risk_low);
        int bgRes = "HIGH".equals(item.riskLevel)
                ? R.drawable.bg_risk_high
                : ("MEDIUM".equals(item.riskLevel) ? R.drawable.bg_risk_medium : R.drawable.bg_risk_low);
        holder.tvBadge.setTextColor(ContextCompat.getColor(holder.itemView.getContext(), colorRes));
        holder.tvBadge.setBackgroundResource(bgRes);

        String formattedDate = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT)
                .format(new Date(item.timestampMillis));
        holder.tvMeta.setText(item.type + " • " + formattedDate);

        StringBuilder sb = new StringBuilder();
        for (String r : item.reasons) {
            sb.append("• ").append(r).append("\n");
        }
        holder.tvReasons.setText(sb.toString().trim());
    }

    @Override
    public int getItemCount() {
        return items.size();
    }

    static class ViewHolder extends RecyclerView.ViewHolder {
        final TextView tvSummary, tvBadge, tvMeta, tvReasons;

        ViewHolder(@NonNull View itemView) {
            super(itemView);
            tvSummary = itemView.findViewById(R.id.tvItemSummary);
            tvBadge = itemView.findViewById(R.id.tvItemBadge);
            tvMeta = itemView.findViewById(R.id.tvItemMeta);
            tvReasons = itemView.findViewById(R.id.tvItemReasons);
        }
    }
}
