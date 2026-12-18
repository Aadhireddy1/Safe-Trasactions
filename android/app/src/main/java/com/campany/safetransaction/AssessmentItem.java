package com.campany.safetransaction;

import java.util.List;

public class AssessmentItem {
    public String id;
    public String type;
    public String inputSummary;
    public String notes;
    public String platform;
    public String source;
    public int riskScore;
    public String riskLevel;
    public List<String> reasons;
    public long timestampMillis;

    public AssessmentItem(
            String id,
            String type,
            String inputSummary,
            int riskScore,
            String riskLevel,
            List<String> reasons,
            long timestampMillis
    ) {
        this(id, type, inputSummary, "", "android", "local", riskScore, riskLevel, reasons, timestampMillis);
    }

    public AssessmentItem(
            String id,
            String type,
            String inputSummary,
            String notes,
            String platform,
            String source,
            int riskScore,
            String riskLevel,
            List<String> reasons,
            long timestampMillis
    ) {
        this.id = id;
        this.type = type;
        this.inputSummary = inputSummary;
        this.notes = notes != null ? notes : "";
        this.platform = platform != null ? platform : "android";
        this.source = source != null ? source : "local";
        this.riskScore = riskScore;
        this.riskLevel = riskLevel;
        this.reasons = reasons;
        this.timestampMillis = timestampMillis;
    }
}
