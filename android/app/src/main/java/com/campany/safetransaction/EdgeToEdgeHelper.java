package com.campany.safetransaction;

import android.app.Activity;
import android.view.View;
import android.view.Window;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/**
 * Ensures proper edge-to-edge system bar handling (especially on Android 15+)
 * so header bars sit cleanly below the status bar with crisp white icons.
 */
public final class EdgeToEdgeHelper {

    private EdgeToEdgeHelper() {}

    public static void apply(Activity activity, View topView, View bottomView) {
        Window window = activity.getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(false);
        }

        final int topOrigLeft = topView != null ? topView.getPaddingLeft() : 0;
        final int topOrigTop = topView != null ? topView.getPaddingTop() : 0;
        final int topOrigRight = topView != null ? topView.getPaddingRight() : 0;
        final int topOrigBottom = topView != null ? topView.getPaddingBottom() : 0;

        final int botOrigLeft = bottomView != null ? bottomView.getPaddingLeft() : 0;
        final int botOrigTop = bottomView != null ? bottomView.getPaddingTop() : 0;
        final int botOrigRight = bottomView != null ? bottomView.getPaddingRight() : 0;
        final int botOrigBottom = bottomView != null ? bottomView.getPaddingBottom() : 0;

        View target = topView != null ? topView : bottomView;
        if (target == null) return;

        ViewCompat.setOnApplyWindowInsetsListener(window.getDecorView(), (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            if (topView != null) {
                topView.setPadding(topOrigLeft, topOrigTop + bars.top, topOrigRight, topOrigBottom);
            }
            if (bottomView != null) {
                bottomView.setPadding(botOrigLeft, botOrigTop, botOrigRight, botOrigBottom + bars.bottom);
            }
            return insets;
        });
        ViewCompat.requestApplyInsets(window.getDecorView());
    }
}
