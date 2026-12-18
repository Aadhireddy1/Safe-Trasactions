package com.campany.safetransaction;

import android.content.Context;
import android.content.SharedPreferences;

import java.util.HashMap;
import java.util.Map;

public final class AppPreferences {

    private static final String PREF_NAME = "upi_shield_prefs_v1";
    private static final String KEY_THEME = "themeId";
    private static final String KEY_LANG = "language";
    private static final String KEY_COMPACT = "compactMode";
    private static final String KEY_AUTO_SYNC = "autoSyncFirebase";
    private static final String KEY_STRICT_ALERTS = "highlightStrictAlerts";
    private static final String KEY_THRESHOLD = "riskThreshold";

    private AppPreferences() {}

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
    }

    public static String getThemeId(Context ctx) {
        return prefs(ctx).getString(KEY_THEME, "ocean_light");
    }

    public static void setThemeId(Context ctx, String themeId) {
        prefs(ctx).edit().putString(KEY_THEME, themeId).apply();
    }

    public static String getLanguage(Context ctx) {
        return prefs(ctx).getString(KEY_LANG, "en");
    }

    public static void setLanguage(Context ctx, String lang) {
        prefs(ctx).edit().putString(KEY_LANG, lang).apply();
    }

    public static boolean isCompactMode(Context ctx) {
        return prefs(ctx).getBoolean(KEY_COMPACT, false);
    }

    public static void setCompactMode(Context ctx, boolean compact) {
        prefs(ctx).edit().putBoolean(KEY_COMPACT, compact).apply();
    }

    public static boolean isAutoSyncFirebase(Context ctx) {
        return prefs(ctx).getBoolean(KEY_AUTO_SYNC, true);
    }

    public static void setAutoSyncFirebase(Context ctx, boolean autoSync) {
        prefs(ctx).edit().putBoolean(KEY_AUTO_SYNC, autoSync).apply();
    }

    public static boolean isHighlightStrictAlerts(Context ctx) {
        return prefs(ctx).getBoolean(KEY_STRICT_ALERTS, true);
    }

    public static void setHighlightStrictAlerts(Context ctx, boolean highlight) {
        prefs(ctx).edit().putBoolean(KEY_STRICT_ALERTS, highlight).apply();
    }

    public static String getRiskThreshold(Context ctx) {
        return prefs(ctx).getString(KEY_THRESHOLD, "STANDARD");
    }

    public static void setRiskThreshold(Context ctx, String threshold) {
        prefs(ctx).edit().putString(KEY_THRESHOLD, threshold).apply();
    }

    public static void resetAll(Context ctx) {
        prefs(ctx).edit()
                .putString(KEY_THEME, "ocean_light")
                .putString(KEY_LANG, "en")
                .putBoolean(KEY_COMPACT, false)
                .putBoolean(KEY_AUTO_SYNC, true)
                .putBoolean(KEY_STRICT_ALERTS, true)
                .putString(KEY_THRESHOLD, "STANDARD")
                .apply();
    }

    public static Map<String, Object> toMap(Context ctx) {
        Map<String, Object> map = new HashMap<>();
        map.put(KEY_THEME, getThemeId(ctx));
        map.put(KEY_LANG, getLanguage(ctx));
        map.put(KEY_COMPACT, isCompactMode(ctx));
        map.put(KEY_AUTO_SYNC, isAutoSyncFirebase(ctx));
        map.put(KEY_STRICT_ALERTS, isHighlightStrictAlerts(ctx));
        map.put(KEY_THRESHOLD, getRiskThreshold(ctx));
        return map;
    }

    public static void applyRemoteMap(Context ctx, Map<String, Object> map) {
        if (map == null) return;
        SharedPreferences.Editor ed = prefs(ctx).edit();
        if (map.get(KEY_THEME) instanceof String) ed.putString(KEY_THEME, (String) map.get(KEY_THEME));
        if (map.get(KEY_LANG) instanceof String) ed.putString(KEY_LANG, (String) map.get(KEY_LANG));
        if (map.get(KEY_COMPACT) instanceof Boolean) ed.putBoolean(KEY_COMPACT, (Boolean) map.get(KEY_COMPACT));
        if (map.get(KEY_AUTO_SYNC) instanceof Boolean) ed.putBoolean(KEY_AUTO_SYNC, (Boolean) map.get(KEY_AUTO_SYNC));
        if (map.get(KEY_STRICT_ALERTS) instanceof Boolean) ed.putBoolean(KEY_STRICT_ALERTS, (Boolean) map.get(KEY_STRICT_ALERTS));
        if (map.get(KEY_THRESHOLD) instanceof String) ed.putString(KEY_THRESHOLD, (String) map.get(KEY_THRESHOLD));
        ed.apply();
    }
}
