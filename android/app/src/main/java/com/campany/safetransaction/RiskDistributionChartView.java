package com.campany.safetransaction;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.util.AttributeSet;
import android.view.View;

/**
 * Lightweight Recharts-style Donut chart for Dashboard Risk Distribution (0-29, 30-64, 65-100).
 */
public class RiskDistributionChartView extends View {

    private final Paint slicePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint trackPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint subTextPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF arcBounds = new RectF();

    private int lowCount = 0;
    private int mediumCount = 0;
    private int highCount = 0;

    public RiskDistributionChartView(Context context) {
        this(context, null);
    }

    public RiskDistributionChartView(Context context, AttributeSet attrs) {
        this(context, attrs, 0);
    }

    public RiskDistributionChartView(Context context, AttributeSet attrs, int defStyleAttr) {
        super(context, attrs, defStyleAttr);
        slicePaint.setStyle(Paint.Style.STROKE);
        slicePaint.setStrokeCap(Paint.Cap.BUTT);

        trackPaint.setStyle(Paint.Style.STROKE);
        trackPaint.setColor(0xFFF1F5F9);

        textPaint.setColor(0xFF0B132B);
        textPaint.setTextAlign(Paint.Align.CENTER);
        textPaint.setFakeBoldText(true);

        subTextPaint.setColor(0xFF64748B);
        subTextPaint.setTextAlign(Paint.Align.CENTER);
    }

    public void setCounts(int low, int medium, int high) {
        this.lowCount = Math.max(0, low);
        this.mediumCount = Math.max(0, medium);
        this.highCount = Math.max(0, high);
        invalidate();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        float w = getWidth();
        float h = getHeight();
        float density = getResources().getDisplayMetrics().density;
        float strokeWidth = 18f * density;
        float size = Math.min(w, h) - strokeWidth - 8f * density;
        if (size <= 0f) return;

        float left = (w - size) / 2f;
        float top = (h - size) / 2f;
        arcBounds.set(left, top, left + size, top + size);

        trackPaint.setStrokeWidth(strokeWidth);
        slicePaint.setStrokeWidth(strokeWidth);
        canvas.drawOval(arcBounds, trackPaint);

        int total = lowCount + mediumCount + highCount;
        textPaint.setTextSize(22f * density);
        subTextPaint.setTextSize(10f * density);

        if (total > 0) {
            int nonZeroSegments = (lowCount > 0 ? 1 : 0) + (mediumCount > 0 ? 1 : 0) + (highCount > 0 ? 1 : 0);
            float gapDegrees = nonZeroSegments > 1 ? 4f : 0f;
            float usableSweep = 360f - (gapDegrees * nonZeroSegments);
            float startAngle = -90f;

            if (lowCount > 0) {
                float sweep = usableSweep * lowCount / total;
                slicePaint.setColor(0xFF10B981);
                canvas.drawArc(arcBounds, startAngle, sweep, false, slicePaint);
                startAngle += sweep + gapDegrees;
            }
            if (mediumCount > 0) {
                float sweep = usableSweep * mediumCount / total;
                slicePaint.setColor(0xFFF59E0B);
                canvas.drawArc(arcBounds, startAngle, sweep, false, slicePaint);
                startAngle += sweep + gapDegrees;
            }
            if (highCount > 0) {
                float sweep = usableSweep * highCount / total;
                slicePaint.setColor(0xFFEF4444);
                canvas.drawArc(arcBounds, startAngle, sweep, false, slicePaint);
            }
        }

        float centerX = w / 2f;
        float centerY = h / 2f;
        canvas.drawText(String.valueOf(total), centerX, centerY + 3f * density, textPaint);
        canvas.drawText("TOTAL", centerX, centerY + 17f * density, subTextPaint);
    }
}
