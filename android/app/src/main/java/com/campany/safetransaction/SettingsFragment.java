package com.campany.safetransaction;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.SwitchCompat;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;

import com.google.android.material.bottomnavigation.BottomNavigationView;

public class SettingsFragment extends Fragment {

    private View rootView;
    private TextView tvActiveBadge, tvNotice;
    private TextView[] themeButtons, langButtons, thresholdButtons;
    private SwitchCompat swCompact, swAutoSync, swStrictAlerts;

    private static final String[] THEME_IDS = {"ocean_light", "midnight_dark", "cyber_shield", "royal_indigo"};
    private static final String[] LANG_CODES = {"en", "hi", "te", "ta"};
    private static final String[] THRESHOLD_MODES = {"STANDARD", "STRICT"};

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        rootView = inflater.inflate(R.layout.fragment_settings, container, false);
        tvActiveBadge = rootView.findViewById(R.id.tvSettingsActiveBadge);
        tvNotice = rootView.findViewById(R.id.tvSettingsNotice);

        themeButtons = new TextView[]{
                rootView.findViewById(R.id.btnThemeOceanLight),
                rootView.findViewById(R.id.btnThemeMidnightDark),
                rootView.findViewById(R.id.btnThemeCyberShield),
                rootView.findViewById(R.id.btnThemeRoyalIndigo)
        };
        langButtons = new TextView[]{
                rootView.findViewById(R.id.btnLangEn),
                rootView.findViewById(R.id.btnLangHi),
                rootView.findViewById(R.id.btnLangTe),
                rootView.findViewById(R.id.btnLangTa)
        };
        thresholdButtons = new TextView[]{
                rootView.findViewById(R.id.btnThresholdStandard),
                rootView.findViewById(R.id.btnThresholdStrict)
        };

        swCompact = rootView.findViewById(R.id.swCompactMode);
        swAutoSync = rootView.findViewById(R.id.swAutoSync);
        swStrictAlerts = rootView.findViewById(R.id.swStrictAlerts);

        for (int i = 0; i < themeButtons.length; i++) {
            final String id = THEME_IDS[i];
            if (themeButtons[i] != null) {
                themeButtons[i].setOnClickListener(v -> {
                    AppPreferences.setThemeId(requireContext(), id);
                    syncAndRefresh("Theme updated to " + ThemeHelper.getPalette(requireContext()).name + ".", true);
                });
            }
        }

        for (int i = 0; i < langButtons.length; i++) {
            final String code = LANG_CODES[i];
            if (langButtons[i] != null) {
                langButtons[i].setOnClickListener(v -> {
                    AppPreferences.setLanguage(requireContext(), code);
                    syncAndRefresh("Language updated (" + code.toUpperCase() + ").", false);
                });
            }
        }

        for (int i = 0; i < thresholdButtons.length; i++) {
            final String mode = THRESHOLD_MODES[i];
            if (thresholdButtons[i] != null) {
                thresholdButtons[i].setOnClickListener(v -> {
                    AppPreferences.setRiskThreshold(requireContext(), mode);
                    syncAndRefresh("Alert threshold set to " + mode + ".", false);
                });
            }
        }

        if (swCompact != null) {
            swCompact.setOnCheckedChangeListener((btn, checked) -> {
                AppPreferences.setCompactMode(requireContext(), checked);
                new FirebaseRepository().syncPreferences(requireContext());
            });
        }
        if (swAutoSync != null) {
            swAutoSync.setOnCheckedChangeListener((btn, checked) -> {
                AppPreferences.setAutoSyncFirebase(requireContext(), checked);
                new FirebaseRepository().syncPreferences(requireContext());
            });
        }
        if (swStrictAlerts != null) {
            swStrictAlerts.setOnCheckedChangeListener((btn, checked) -> {
                AppPreferences.setHighlightStrictAlerts(requireContext(), checked);
                new FirebaseRepository().syncPreferences(requireContext());
            });
        }

        Button btnOpenProfile = rootView.findViewById(R.id.btnSettingsOpenProfile);
        if (btnOpenProfile != null) {
            btnOpenProfile.setOnClickListener(v -> {
                BottomNavigationView nav = requireActivity().findViewById(R.id.bottomNav);
                if (nav != null) nav.setSelectedItemId(R.id.nav_profile);
            });
        }

        Button btnClearLocal = rootView.findViewById(R.id.btnSettingsClearLocal);
        if (btnClearLocal != null) {
            btnClearLocal.setOnClickListener(v -> {
                FirebaseRepository.clearOfflineHistory();
                showNotice("Local offline assessment cache cleared.");
            });
        }

        Button btnReset = rootView.findViewById(R.id.btnSettingsResetAll);
        if (btnReset != null) {
            btnReset.setOnClickListener(v -> {
                AppPreferences.resetAll(requireContext());
                syncAndRefresh("All preferences restored to defaults.", true);
            });
        }

        bindState();
        ThemeHelper.applyToFragmentRoot(rootView, requireContext());
        return rootView;
    }

    private void syncAndRefresh(String msg, boolean recreateForTheme) {
        new FirebaseRepository().syncPreferences(requireContext());
        if (recreateForTheme && isAdded()) {
            requireActivity().recreate();
            return;
        }
        bindState();
        if (getActivity() instanceof MainActivity) {
            ((MainActivity) getActivity()).refreshLocaleAndTheme("settings");
        }
        showNotice(msg);
    }

    private void bindState() {
        ThemeHelper.Palette p = ThemeHelper.getPalette(requireContext());
        String lang = AppPreferences.getLanguage(requireContext());
        String threshold = AppPreferences.getRiskThreshold(requireContext());

        if (tvActiveBadge != null) {
            tvActiveBadge.setText(p.name + " • " + lang.toUpperCase());
        }

        for (int i = 0; i < THEME_IDS.length; i++) {
            updatePill(themeButtons[i], THEME_IDS[i].equals(p.id));
        }
        for (int i = 0; i < LANG_CODES.length; i++) {
            updatePill(langButtons[i], LANG_CODES[i].equals(lang));
        }
        for (int i = 0; i < THRESHOLD_MODES.length; i++) {
            updatePill(thresholdButtons[i], THRESHOLD_MODES[i].equals(threshold));
        }

        if (swCompact != null) swCompact.setChecked(AppPreferences.isCompactMode(requireContext()));
        if (swAutoSync != null) swAutoSync.setChecked(AppPreferences.isAutoSyncFirebase(requireContext()));
        if (swStrictAlerts != null) swStrictAlerts.setChecked(AppPreferences.isHighlightStrictAlerts(requireContext()));
    }

    private void updatePill(TextView tv, boolean active) {
        if (tv == null) return;
        if (active) {
            tv.setBackgroundResource(R.drawable.bg_chip_selected);
            tv.setTextColor(ContextCompat.getColor(requireContext(), android.R.color.white));
        } else {
            tv.setBackgroundResource(R.drawable.bg_chip_unselected);
            tv.setTextColor(ContextCompat.getColor(requireContext(), R.color.text_primary));
        }
    }

    private void showNotice(String msg) {
        if (tvNotice == null) return;
        tvNotice.setText(msg);
        tvNotice.setVisibility(View.VISIBLE);
    }
}
