package com.campany.safetransaction;

import android.app.Activity;
import android.content.Context;
import android.graphics.drawable.GradientDrawable;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.TextView;

public final class ThemeHelper {

    public static final class Palette {
        public final String id;
        public final String name;
        public final boolean isDark;
        public final int navy;
        public final int bg;
        public final int card;
        public final int subtle;
        public final int border;
        public final int textPrimary;
        public final int textSecondary;
        public final int accent;

        Palette(String id, String name, boolean isDark, int navy, int bg, int card, int subtle,
                int border, int textPrimary, int textSecondary, int accent) {
            this.id = id;
            this.name = name;
            this.isDark = isDark;
            this.navy = navy;
            this.bg = bg;
            this.card = card;
            this.subtle = subtle;
            this.border = border;
            this.textPrimary = textPrimary;
            this.textSecondary = textSecondary;
            this.accent = accent;
        }
    }

    private ThemeHelper() {}

    public static Palette getPalette(Context ctx) {
        String id = AppPreferences.getThemeId(ctx);
        switch (id) {
            case "midnight_dark":
                return new Palette("midnight_dark", "Midnight Dark", true,
                        0xFF060B19, 0xFF0F172A, 0xFF1E293B, 0xFF0F172A,
                        0xFF334155, 0xFFF8FAFC, 0xFFCBD5E1, 0xFF38BDF8);
            case "cyber_shield":
                return new Palette("cyber_shield", "Cyber Shield", true,
                        0xFF041418, 0xFF071B20, 0xFF0E2930, 0xFF071B20,
                        0xFF1E4652, 0xFFECFDF5, 0xFFA7F3D0, 0xFF14B8A6);
            case "royal_indigo":
                return new Palette("royal_indigo", "Royal Indigo", false,
                        0xFF1E1B4B, 0xFFF5F3FF, 0xFFFFFFFF, 0xFFFAF5FF,
                        0xFFDDD6FE, 0xFF1E1B4B, 0xFF4C1D95, 0xFF6366F1);
            default:
                return new Palette("ocean_light", "Ocean Light", false,
                        0xFF0B132B, 0xFFF8FAFC, 0xFFFFFFFF, 0xFFF8FAFC,
                        0xFFE2E8F0, 0xFF0F172A, 0xFF475569, 0xFF0EA5E9);
        }
    }

    public static GradientDrawable cardDrawable(Context ctx, Palette p, int radiusDp) {
        float density = ctx.getResources().getDisplayMetrics().density;
        GradientDrawable d = new GradientDrawable();
        d.setColor(p.card);
        d.setCornerRadius(radiusDp * density);
        d.setStroke(Math.max(1, Math.round(1f * density)), p.border);
        return d;
    }

    public static GradientDrawable subtleDrawable(Context ctx, Palette p, int radiusDp) {
        float density = ctx.getResources().getDisplayMetrics().density;
        GradientDrawable d = new GradientDrawable();
        d.setColor(p.subtle);
        d.setCornerRadius(radiusDp * density);
        d.setStroke(Math.max(1, Math.round(1f * density)), p.border);
        return d;
    }

    /**
     * Applies background and text colors cleanly when a dark theme or Royal Indigo is active.
     */
    public static void applyToFragmentRoot(View root, Context ctx) {
        if (root == null || ctx == null) return;
        Palette p = getPalette(ctx);
        if ("ocean_light".equals(p.id)) {
            return; // XML defaults already use exact Ocean Light tokens
        }
        root.setBackgroundColor(p.bg);
        recolorTree(root, ctx, p);
    }

    public static void applyToActivity(Activity activity, View navyTopBar) {
        if (activity == null) return;
        Palette p = getPalette(activity);
        activity.getWindow().setStatusBarColor(p.navy);
        if (navyTopBar != null) navyTopBar.setBackgroundColor(p.navy);
        if ("ocean_light".equals(p.id)) return;
        View root = activity.findViewById(android.R.id.content);
        if (root != null) {
            recolorTree(root, activity, p);
        }
    }

    private static void recolorTree(View v, Context ctx, Palette p) {
        Object tag = v.getTag();
        String tagStr = tag instanceof String ? (String) tag : "";

        if ("card".equals(tagStr)) {
            v.setBackground(cardDrawable(ctx, p, 16));
        } else if ("subtle".equals(tagStr)) {
            v.setBackground(subtleDrawable(ctx, p, 12));
        } else if ("surface_header".equals(tagStr)) {
            v.setBackgroundColor(p.card);
        } else if ("navy_brand".equals(tagStr)) {
            v.setBackgroundColor(p.navy);
        } else if ("page_bg".equals(tagStr)) {
            v.setBackgroundColor(p.bg);
        }

        if (v instanceof EditText) {
            EditText et = (EditText) v;
            et.setBackground(subtleDrawable(ctx, p, 12));
            et.setTextColor(p.textPrimary);
            et.setHintTextColor(0xFF94A3B8);
        } else if (p.isDark && v instanceof TextView && !"preserve_color".equals(tagStr) && !"navy_text".equals(tagStr)) {
            TextView tv = (TextView) v;
            int current = tv.getCurrentTextColor();
            if (current == 0xFF0F172A || current == 0xFF0B132B) {
                tv.setTextColor(p.textPrimary);
            } else if (current == 0xFF475569 || current == 0xFF64748B) {
                tv.setTextColor(p.textSecondary);
            }
        }

        if (v instanceof ViewGroup && !"navy_hero".equals(tagStr)) {
            ViewGroup vg = (ViewGroup) v;
            for (int i = 0; i < vg.getChildCount(); i++) {
                recolorTree(vg.getChildAt(i), ctx, p);
            }
        }
    }
}
