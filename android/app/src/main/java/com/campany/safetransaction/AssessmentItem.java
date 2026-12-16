package com.campany.safetransaction;

import java.util.List;

public class AssessmentItem {
    public String id;
    public String type;
    public String inputSummary;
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
        this.id = id;
        this.type = type;
        this.inputSummary = inputSummary;
        this.riskScore = riskScore;
        this.riskLevel = riskLevel;
        this.reasons = reasons;
        this.timestampMillis = timestampMillis;
    }
}
