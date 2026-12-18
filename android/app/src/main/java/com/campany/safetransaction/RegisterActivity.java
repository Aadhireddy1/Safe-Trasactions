package com.campany.safetransaction;

import android.content.Intent;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.UserProfileChangeRequest;

public class RegisterActivity extends AppCompatActivity {

    private EditText etName, etEmail, etPassword;
    private TextView tvError;
    private FirebaseAuth auth;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_register);
        EdgeToEdgeHelper.apply(this, findViewById(R.id.registerTopHeader), findViewById(R.id.registerScroll));
        ThemeHelper.applyToActivity(this, findViewById(R.id.registerTopHeader));

        auth = FirebaseAuth.getInstance();
        etName = findViewById(R.id.etRegName);
        etEmail = findViewById(R.id.etRegEmail);
        etPassword = findViewById(R.id.etRegPassword);
        tvError = findViewById(R.id.tvRegError);

        Button btnRegister = findViewById(R.id.btnRegister);
        Button btnBackLogin = findViewById(R.id.btnBackLogin);
        TextView tabRegLogin = findViewById(R.id.tabRegLogin);

        btnRegister.setOnClickListener(v -> registerUser());
        btnBackLogin.setOnClickListener(v -> finish());
        if (tabRegLogin != null) {
            tabRegLogin.setOnClickListener(v -> finish());
        }
    }

    private void registerUser() {
        String name = etName.getText().toString().trim();
        String email = etEmail.getText().toString().trim();
        String pass = etPassword.getText().toString();

        if (TextUtils.isEmpty(name) || TextUtils.isEmpty(email) || pass.length() < 6) {
            tvError.setText("Enter your full name, valid email, and password (6+ characters).");
            tvError.setVisibility(View.VISIBLE);
            return;
        }

        tvError.setVisibility(View.GONE);
        auth.createUserWithEmailAndPassword(email, pass)
                .addOnSuccessListener(res -> {
                    if (res.getUser() != null) {
                        res.getUser().updateProfile(
                                new UserProfileChangeRequest.Builder().setDisplayName(name).build()
                        );
                    }
                    new FirebaseRepository().ensureUserProfile(res.getUser(), name, () -> {
                        auth.signOut();
                        Intent intent = new Intent(this, LoginActivity.class);
                        intent.putExtra("prefillEmail", email);
                        intent.putExtra("registeredNotice",
                                "Account created successfully! Please sign in with your email and password to enter the application.");
                        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                        startActivity(intent);
                        finish();
                    });
                })
                .addOnFailureListener(e -> {
                    tvError.setText(e.getMessage());
                    tvError.setVisibility(View.VISIBLE);
                });
    }
}
