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

    private BottomNavigationView bottomNav;
    private TextView tvHeaderPageTitle;
    private LinearLayout layoutMobileDrawer;
    private TextView[] drawerItems;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        EdgeToEdgeHelper.apply(this, findViewById(R.id.mainTopNavyBar), findViewById(R.id.bottomNav));

        bottomNav = findViewById(R.id.bottomNav);
        tvHeaderPageTitle = findViewById(R.id.tvHeaderPageTitle);
        layoutMobileDrawer = findViewById(R.id.layoutMobileDrawer);

        drawerItems = new TextView[]{
                findViewById(R.id.drawerNavHome),
                findViewById(R.id.drawerNavScanner),
                findViewById(R.id.drawerNavTransaction),
                findViewById(R.id.drawerNavHistory),
                findViewById(R.id.drawerNavAwareness),
                findViewById(R.id.drawerNavProfile)
        };

        bottomNav.setOnItemSelectedListener(item -> {
            Fragment selected;
            String title;
            int drawerIdx;
            int id = item.getItemId();
            if (id == R.id.nav_scanner) {
                selected = new ScannerFragment();
                title = "URL Scanner";
                drawerIdx = 1;
            } else if (id == R.id.nav_transaction) {
                selected = new TransactionFragment();
                title = "Transaction Risk";
                drawerIdx = 2;
            } else if (id == R.id.nav_history) {
                selected = new HistoryFragment();
                title = "Assessment History";
                drawerIdx = 3;
            } else if (id == R.id.nav_profile) {
                selected = new ProfileFragment();
                title = "User Profile";
                drawerIdx = 5;
            } else {
                selected = new HomeFragment();
                title = "Dashboard";
                drawerIdx = 0;
            }
            openPage(selected, title, drawerIdx);
            return true;
        });

        if (savedInstanceState == null) {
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

        View btnSettings = findViewById(R.id.btnHeaderSettings);
        if (btnSettings != null) {
            btnSettings.setOnClickListener(v -> selectBottomTab(R.id.nav_profile));
        }

        View btnSignOut = findViewById(R.id.btnHeaderSignOut);
        if (btnSignOut != null) {
            btnSignOut.setOnClickListener(v -> performSignOut());
        }
    }

    public void openAwareness() {
        openPage(new AwarenessFragment(), "Security Awareness", 4);
    }

    private void selectBottomTab(int tabId) {
        if (layoutMobileDrawer != null) layoutMobileDrawer.setVisibility(View.GONE);
        if (bottomNav != null) bottomNav.setSelectedItemId(tabId);
    }

    private void openPage(Fragment fragment, String title, int activeIdx) {
        if (tvHeaderPageTitle != null) tvHeaderPageTitle.setText(title);
        if (layoutMobileDrawer != null) layoutMobileDrawer.setVisibility(View.GONE);
        highlightDrawerItem(activeIdx);
        getSupportFragmentManager()
                .beginTransaction()
                .replace(R.id.fragmentContainer, fragment)
                .commit();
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
