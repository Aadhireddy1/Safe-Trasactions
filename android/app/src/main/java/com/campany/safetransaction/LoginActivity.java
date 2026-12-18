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

import com.google.firebase.auth.FirebaseAuth;

public class LoginActivity extends AppCompatActivity {

    private EditText etEmail, etPassword;
    private TextView tvStatus;
    private FirebaseAuth auth;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_login);
        EdgeToEdgeHelper.apply(this, findViewById(R.id.loginTopHeader), findViewById(R.id.loginFooter));

        auth = FirebaseAuth.getInstance();
        etEmail = findViewById(R.id.etLoginEmail);
        etPassword = findViewById(R.id.etLoginPassword);
        tvStatus = findViewById(R.id.tvLoginStatus);

        String prefillEmail = getIntent().getStringExtra("prefillEmail");
        String registeredNotice = getIntent().getStringExtra("registeredNotice");
        if (prefillEmail != null && !prefillEmail.isEmpty()) {
            etEmail.setText(prefillEmail);
        }
        if (registeredNotice != null && !registeredNotice.isEmpty()) {
            Toast.makeText(this, registeredNotice, Toast.LENGTH_LONG).show();
        }

        Button btnLogin = findViewById(R.id.btnLogin);
        Button btnForgot = findViewById(R.id.btnForgotPassword);
        Button btnRegister = findViewById(R.id.btnGoRegister);
        Button btnOffline = findViewById(R.id.btnOfflineDemo);

        TextView tabRegister = findViewById(R.id.tabAuthRegister);
        TextView tabForgot = findViewById(R.id.tabAuthForgot);
        TextView btnHeaderOverview = findViewById(R.id.btnHeaderOverview);
        ScrollView loginScroll = findViewById(R.id.loginScroll);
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

    private void performLogin() {
        String email = etEmail.getText().toString().trim();
        String pass = etPassword.getText().toString();
        if (TextUtils.isEmpty(email) || TextUtils.isEmpty(pass)) {
            showError("Enter both email and password.");
            return;
        }
        tvStatus.setVisibility(View.GONE);
        auth.signInWithEmailAndPassword(email, pass)
                .addOnSuccessListener(res -> {
                    new FirebaseRepository().ensureUserProfile(res.getUser(), null);
                    startActivity(new Intent(this, MainActivity.class));
                    finish();
                })
                .addOnFailureListener(e -> showError(e.getMessage()));
    }

    private void sendResetEmail() {
        String email = etEmail.getText().toString().trim();
        if (TextUtils.isEmpty(email)) {
            showError("Enter your email first to receive a password reset link.");
            return;
        }
        auth.sendPasswordResetEmail(email)
                .addOnSuccessListener(unused -> Toast.makeText(this, "Reset email sent.", Toast.LENGTH_LONG).show())
                .addOnFailureListener(e -> showError(e.getMessage()));
    }

    private void showError(String msg) {
        tvStatus.setText(msg != null ? msg : "Authentication error");
        tvStatus.setVisibility(View.VISIBLE);
    }
}
