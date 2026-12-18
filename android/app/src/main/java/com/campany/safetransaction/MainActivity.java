package com.campany.safetransaction;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.ImageButton;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;

import com.google.android.material.bottomnavigation.BottomNavigationView;
import com.google.firebase.auth.FirebaseAuth;

public class MainActivity extends AppCompatActivity {

    private static final String STATE_PAGE_KEY = "active_page_key";

    private BottomNavigationView bottomNav;
    private TextView tvHeaderPageTitle, tvHeaderSettingsLabel, tvHeaderSignOutLabel;
    private LinearLayout layoutMobileDrawer;
    private TextView[] drawerItems;
    private String currentPageKey = "dashboard";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        EdgeToEdgeHelper.apply(this, findViewById(R.id.mainTopNavyBar), findViewById(R.id.bottomNav));

        bottomNav = findViewById(R.id.bottomNav);
        tvHeaderPageTitle = findViewById(R.id.tvHeaderPageTitle);
        tvHeaderSettingsLabel = findViewById(R.id.tvHeaderSettingsLabel);
        tvHeaderSignOutLabel = findViewById(R.id.tvHeaderSignOutLabel);
        layoutMobileDrawer = findViewById(R.id.layoutMobileDrawer);

        drawerItems = new TextView[]{
                findViewById(R.id.drawerNavHome),
                findViewById(R.id.drawerNavScanner),
                findViewById(R.id.drawerNavTransaction),
                findViewById(R.id.drawerNavHistory),
                findViewById(R.id.drawerNavAwareness),
                findViewById(R.id.drawerNavProfile),
                findViewById(R.id.drawerNavSettings)
        };

        bottomNav.setOnItemSelectedListener(item -> {
            android.view.Menu menu = bottomNav.getMenu();
            int gid = menu.size() > 0 ? menu.getItem(0).getGroupId() : 0;
            menu.setGroupCheckable(gid, true, true);
            item.setChecked(true);
            Fragment selected;
            String key;
            int drawerIdx;
            int id = item.getItemId();
            if (id == R.id.nav_scanner) {
                selected = new ScannerFragment();
                key = "scanner";
                drawerIdx = 1;
            } else if (id == R.id.nav_transaction) {
                selected = new TransactionFragment();
                key = "transaction";
                drawerIdx = 2;
            } else if (id == R.id.nav_history) {
                selected = new HistoryFragment();
                key = "history";
                drawerIdx = 3;
            } else if (id == R.id.nav_profile) {
                selected = new ProfileFragment();
                key = "profile";
                drawerIdx = 5;
            } else {
                selected = new HomeFragment();
                key = "dashboard";
                drawerIdx = 0;
            }
            openPage(selected, key, drawerIdx);
            return true;
        });

        String restoredKey = savedInstanceState != null ? savedInstanceState.getString(STATE_PAGE_KEY) : null;
        if ("settings".equals(restoredKey)) {
            openSettings();
        } else if ("awareness".equals(restoredKey)) {
            openAwareness();
        } else if (savedInstanceState == null) {
            bottomNav.setSelectedItemId(R.id.nav_home);
        }

        ImageButton btnMobileMenu = findViewById(R.id.btnMobileMenu);
        if (btnMobileMenu != null && layoutMobileDrawer != null) {
            btnMobileMenu.setOnClickListener(v -> {
                boolean open = layoutMobileDrawer.getVisibility() == View.VISIBLE;
                layoutMobileDrawer.setVisibility(open ? View.GONE : View.VISIBLE);
            });
        }

        View btnHeaderAwareness = findViewById(R.id.btnHeaderAwareness);
        if (btnHeaderAwareness != null) {
            btnHeaderAwareness.setOnClickListener(v -> openAwareness());
        }

        if (drawerItems[0] != null) drawerItems[0].setOnClickListener(v -> selectBottomTab(R.id.nav_home));
        if (drawerItems[1] != null) drawerItems[1].setOnClickListener(v -> selectBottomTab(R.id.nav_scanner));
        if (drawerItems[2] != null) drawerItems[2].setOnClickListener(v -> selectBottomTab(R.id.nav_transaction));
        if (drawerItems[3] != null) drawerItems[3].setOnClickListener(v -> selectBottomTab(R.id.nav_history));
        if (drawerItems[4] != null) drawerItems[4].setOnClickListener(v -> openAwareness());
        if (drawerItems[5] != null) drawerItems[5].setOnClickListener(v -> selectBottomTab(R.id.nav_profile));
        if (drawerItems[6] != null) drawerItems[6].setOnClickListener(v -> openSettings());

        View btnSettings = findViewById(R.id.btnHeaderSettings);
        if (btnSettings != null) {
            btnSettings.setOnClickListener(v -> openSettings());
        }

        View btnSignOut = findViewById(R.id.btnHeaderSignOut);
        if (btnSignOut != null) {
            btnSignOut.setOnClickListener(v -> performSignOut());
        }

        refreshLocaleAndTheme(currentPageKey);
        new FirebaseRepository().pullPreferences(this, () -> {
            if (!isFinishing()) {
                refreshLocaleAndTheme(currentPageKey);
            }
        });
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putString(STATE_PAGE_KEY, currentPageKey);
    }

    public void openAwareness() {
        clearBottomNavHighlight();
        openPage(new AwarenessFragment(), "awareness", 4, true);
    }

    public void openSettings() {
        clearBottomNavHighlight();
        openPage(new SettingsFragment(), "settings", 6, true);
    }

    private void clearBottomNavHighlight() {
        if (bottomNav == null) return;
        android.view.Menu menu = bottomNav.getMenu();
        int gid = menu.size() > 0 ? menu.getItem(0).getGroupId() : 0;
        menu.setGroupCheckable(gid, true, false);
        for (int i = 0; i < menu.size(); i++) {
            menu.getItem(i).setChecked(false);
        }
    }

    public void refreshLocaleAndTheme(String pageKey) {
        currentPageKey = pageKey;
        if (tvHeaderPageTitle != null) {
            tvHeaderPageTitle.setText(LocaleStrings.getTitle(this, pageKey));
        }
        if (tvHeaderSettingsLabel != null) {
            tvHeaderSettingsLabel.setText(LocaleStrings.getTitle(this, "btn_settings"));
        }
        if (tvHeaderSignOutLabel != null) {
            tvHeaderSignOutLabel.setText(LocaleStrings.getTitle(this, "btn_sign_out"));
        }
        if (drawerItems != null) {
            String[] keys = {"dashboard", "scanner", "transaction", "history", "awareness", "profile", "settings"};
            for (int i = 0; i < Math.min(drawerItems.length, keys.length); i++) {
                if (drawerItems[i] != null) {
                    drawerItems[i].setText(LocaleStrings.getTitle(this, keys[i]));
                }
            }
        }
        ThemeHelper.applyToActivity(this, findViewById(R.id.mainTopNavyBar));
    }

    private void selectBottomTab(int tabId) {
        if (layoutMobileDrawer != null) layoutMobileDrawer.setVisibility(View.GONE);
        if (bottomNav != null) bottomNav.setSelectedItemId(tabId);
    }

    private void openPage(Fragment fragment, String key, int activeIdx) {
        openPage(fragment, key, activeIdx, false);
    }

    private void openPage(Fragment fragment, String key, int activeIdx, boolean addToBackStack) {
        currentPageKey = key;
        if (tvHeaderPageTitle != null) tvHeaderPageTitle.setText(LocaleStrings.getTitle(this, key));
        if (layoutMobileDrawer != null) layoutMobileDrawer.setVisibility(View.GONE);
        highlightDrawerItem(activeIdx);
        androidx.fragment.app.FragmentTransaction tx = getSupportFragmentManager()
                .beginTransaction()
                .replace(R.id.fragmentContainer, fragment);
        if (addToBackStack) {
            tx.addToBackStack(key);
        }
        tx.commit();
    }

    private void highlightDrawerItem(int activeIdx) {
        if (drawerItems == null) return;
        for (int i = 0; i < drawerItems.length; i++) {
            TextView item = drawerItems[i];
            if (item == null) continue;
            if (i == activeIdx) {
                item.setBackgroundResource(R.drawable.bg_nav_item_active);
                item.setTextColor(ContextCompat.getColor(this, android.R.color.white));
            } else {
                item.setBackgroundResource(android.R.color.transparent);
                item.setTextColor(0xFFCBD5E1);
            }
        }
    }

    private void performSignOut() {
        FirebaseAuth.getInstance().signOut();
        Intent intent = new Intent(this, LoginActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        startActivity(intent);
    }
}
