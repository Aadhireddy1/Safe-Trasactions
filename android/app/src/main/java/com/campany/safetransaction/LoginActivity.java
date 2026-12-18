package com.campany.safetransaction;

import android.content.Intent;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

import com.google.firebase.auth.FirebaseAuth;

public class LoginActivity extends AppCompatActivity {

    private EditText etEmail, etPassword;
    private TextView tvStatus;
    private FirebaseAuth auth;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_login);
        ScrollView loginScroll = findViewById(R.id.loginScroll);
        View rootView = loginScroll != null && loginScroll.getParent() instanceof View
                ? (View) loginScroll.getParent()
                : loginScroll;
        EdgeToEdgeHelper.apply(this, findViewById(R.id.loginTopHeader), rootView);
        ThemeHelper.applyToActivity(this, findViewById(R.id.loginTopHeader));

        auth = FirebaseAuth.getInstance();
        etEmail = findViewById(R.id.etLoginEmail);
        etPassword = findViewById(R.id.etLoginPassword);
        tvStatus = findViewById(R.id.tvLoginStatus);

        handleIntentNotices(getIntent());

        Button btnLogin = findViewById(R.id.btnLogin);
        Button btnForgot = findViewById(R.id.btnForgotPassword);
        Button btnRegister = findViewById(R.id.btnGoRegister);
        Button btnOffline = findViewById(R.id.btnOfflineDemo);

        TextView tabRegister = findViewById(R.id.tabAuthRegister);
        TextView tabForgot = findViewById(R.id.tabAuthForgot);
        TextView btnHeaderOverview = findViewById(R.id.btnHeaderOverview);
        View sectionCapabilities = findViewById(R.id.sectionCapabilities);

        btnLogin.setOnClickListener(v -> performLogin());
        btnForgot.setOnClickListener(v -> sendResetEmail());
        btnRegister.setOnClickListener(v -> startActivity(new Intent(this, RegisterActivity.class)));

        if (tabRegister != null) {
            tabRegister.setOnClickListener(v -> startActivity(new Intent(this, RegisterActivity.class)));
        }
        if (tabForgot != null) {
            tabForgot.setOnClickListener(v -> sendResetEmail());
        }
        if (btnHeaderOverview != null && loginScroll != null && sectionCapabilities != null) {
            btnHeaderOverview.setOnClickListener(v ->
                    loginScroll.smoothScrollTo(0, sectionCapabilities.getTop()));
        }

        btnOffline.setOnClickListener(v -> {
            startActivity(new Intent(this, MainActivity.class));
            finish();
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIntentNotices(intent);
    }

    private void handleIntentNotices(Intent intent) {
        if (intent == null) return;
        String prefillEmail = intent.getStringExtra("prefillEmail");
        String registeredNotice = intent.getStringExtra("registeredNotice");
        if (prefillEmail != null && !prefillEmail.isEmpty()) {
            etEmail.setText(prefillEmail);
            etPassword.setText("");
        }
        if (registeredNotice != null && !registeredNotice.isEmpty()) {
            showSuccess(registeredNotice);
        }
    }

    private void performLogin() {
        String email = etEmail.getText().toString().trim();
        String pass = etPassword.getText().toString();
        if (TextUtils.isEmpty(email) || TextUtils.isEmpty(pass)) {
            showError("Enter both email and password.");
            return;
        }
        tvStatus.setVisibility(View.GONE);
        auth.signInWithEmailAndPassword(email, pass)
                .addOnSuccessListener(res -> new FirebaseRepository().ensureUserProfile(res.getUser(), null, () -> {
                    startActivity(new Intent(this, MainActivity.class));
                    finish();
                }))
                .addOnFailureListener(e -> showError(e.getMessage()));
    }

    private void sendResetEmail() {
        String email = etEmail.getText().toString().trim();
        if (TextUtils.isEmpty(email)) {
            showError("Enter your email first to receive a password reset link.");
            return;
        }
        auth.sendPasswordResetEmail(email)
                .addOnSuccessListener(unused -> {
                    showSuccess("Password reset instructions sent to " + email + ".");
                    Toast.makeText(this, "Reset email sent.", Toast.LENGTH_LONG).show();
                })
                .addOnFailureListener(e -> showError(e.getMessage()));
    }

    private void showError(String msg) {
        tvStatus.setBackgroundResource(R.drawable.bg_risk_high);
        tvStatus.setTextColor(ContextCompat.getColor(this, R.color.risk_high_text));
        tvStatus.setText(msg != null ? msg : "Authentication error");
        tvStatus.setVisibility(View.VISIBLE);
    }

    private void showSuccess(String msg) {
        tvStatus.setBackgroundResource(R.drawable.bg_risk_low);
        tvStatus.setTextColor(ContextCompat.getColor(this, R.color.risk_low_text));
        tvStatus.setText(msg);
        tvStatus.setVisibility(View.VISIBLE);
    }
}
