package com.campany.safetransaction;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import androidx.appcompat.app.AppCompatActivity;

import com.google.firebase.auth.FirebaseAuth;

public class SplashActivity extends AppCompatActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_splash);
        EdgeToEdgeHelper.apply(this, findViewById(R.id.splashRoot), findViewById(R.id.splashRoot));

        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            Class<?> target = FirebaseAuth.getInstance().getCurrentUser() != null
                    ? MainActivity.class
                    : LoginActivity.class;
            startActivity(new Intent(SplashActivity.this, target));
            finish();
        }, 900);
    }
}
