package com.campany.safetransaction;

import android.content.Intent;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.firestore.FirebaseFirestore;

public class ProfileFragment extends Fragment {

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_profile, container, false);
        TextView tvName = view.findViewById(R.id.tvProfileName);
        TextView tvEmail = view.findViewById(R.id.tvProfileEmail);
        TextView tvUid = view.findViewById(R.id.tvProfileUid);
        TextView tvRole = view.findViewById(R.id.tvProfileRole);
        Button btnLogout = view.findViewById(R.id.btnLogout);

        FirebaseUser user = FirebaseAuth.getInstance().getCurrentUser();
        if (user != null) {
            tvEmail.setText(user.getEmail() != null ? user.getEmail() : "Signed in user");
            tvName.setText(user.getDisplayName() != null ? user.getDisplayName() : "UPI Shield User");
            if (tvUid != null) tvUid.setText(user.getUid());
            FirebaseFirestore.getInstance().collection("users").document(user.getUid()).get()
                    .addOnSuccessListener(doc -> {
                        if (!isAdded() || !doc.exists()) return;
                        String name = doc.getString("displayName");
                        String role = doc.getString("role");
                        if (name != null) tvName.setText(name);
                        if (role != null) tvRole.setText("Role: " + role.toUpperCase());
                    });
        } else {
            tvName.setText("Evaluation User (Local Mode)");
            tvEmail.setText("Offline Evaluation Mode");
            if (tvUid != null) tvUid.setText("demo-local-user");
        }

        btnLogout.setOnClickListener(v -> {
            FirebaseAuth.getInstance().signOut();
            Intent intent = new Intent(getActivity(), LoginActivity.class);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            startActivity(intent);
        });

        return view;
    }
}
