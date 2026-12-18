package com.campany.safetransaction;

import android.content.Intent;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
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
        EditText etDisplayName = view.findViewById(R.id.etProfileDisplayName);
        EditText etPhone = view.findViewById(R.id.etProfilePhone);
        EditText etNotes = view.findViewById(R.id.etProfileNotes);
        Button btnSaveName = view.findViewById(R.id.btnSaveDisplayName);
        TextView tvStatus = view.findViewById(R.id.tvProfileStatus);
        Button btnReset = view.findViewById(R.id.btnProfileResetPassword);
        Button btnOpenSettings = view.findViewById(R.id.btnOpenSettingsFromProfile);
        Button btnLogout = view.findViewById(R.id.btnLogout);

        if (btnOpenSettings != null) {
            btnOpenSettings.setOnClickListener(v -> {
                if (getActivity() instanceof MainActivity) {
                    ((MainActivity) getActivity()).openSettings();
                }
            });
        }

        FirebaseUser user = FirebaseAuth.getInstance().getCurrentUser();
        if (user != null) {
            String initialName = user.getDisplayName() != null && !user.getDisplayName().isEmpty()
                    ? user.getDisplayName()
                    : "UPI Shield User";
            tvEmail.setText(user.getEmail() != null ? user.getEmail() : "Signed in user");
            tvName.setText(initialName);
            if (etDisplayName != null) etDisplayName.setText(initialName);
            if (tvUid != null) tvUid.setText(user.getUid());

            FirebaseFirestore.getInstance().collection("users").document(user.getUid()).get()
                    .addOnSuccessListener(doc -> {
                        if (!isAdded() || !doc.exists()) return;
                        String name = doc.getString("displayName");
                        String phone = doc.getString("phone");
                        String notes = doc.getString("notes");
                        String role = doc.getString("role");
                        if (name != null && !name.isEmpty()) {
                            tvName.setText(name);
                            if (etDisplayName != null) etDisplayName.setText(name);
                        }
                        if (phone != null && etPhone != null) etPhone.setText(phone);
                        if (notes != null && etNotes != null) etNotes.setText(notes);
                        if (role != null && tvRole != null) {
                            tvRole.setText("Role: " + role.toUpperCase());
                        }
                    });
        } else {
            String offlineName = FirebaseRepository.getOfflineDisplayName();
            tvName.setText(offlineName);
            tvEmail.setText("Local Evaluation Mode");
            if (etDisplayName != null) etDisplayName.setText(offlineName);
            if (etPhone != null) etPhone.setText(FirebaseRepository.getOfflinePhone());
            if (etNotes != null) etNotes.setText(FirebaseRepository.getOfflineNotes());
            if (tvUid != null) tvUid.setText("demo-local-user");
            if (btnReset != null) btnReset.setVisibility(View.GONE);
        }

        if (btnSaveName != null && etDisplayName != null && tvStatus != null) {
            btnSaveName.setOnClickListener(v -> {
                String nextName = etDisplayName.getText().toString().trim();
                String phoneVal = etPhone != null ? etPhone.getText().toString().trim() : "";
                String notesVal = etNotes != null ? etNotes.getText().toString().trim() : "";
                new FirebaseRepository().updateUserDetails(nextName, phoneVal, notesVal, new FirebaseRepository.Callback<String>() {
                    @Override
                    public void onSuccess(String updated) {
                        if (!isAdded()) return;
                        tvName.setText(updated);
                        tvStatus.setText("User details saved to Firestore & synced across Web and Android.");
                        tvStatus.setBackgroundResource(R.drawable.bg_risk_low);
                        tvStatus.setTextColor(ContextCompat.getColor(requireContext(), R.color.risk_low_text));
                        tvStatus.setVisibility(View.VISIBLE);
                    }

                    @Override
                    public void onError(String message) {
                        if (!isAdded()) return;
                        tvStatus.setText(message);
                        tvStatus.setBackgroundResource(R.drawable.bg_risk_high);
                        tvStatus.setTextColor(ContextCompat.getColor(requireContext(), R.color.risk_high_text));
                        tvStatus.setVisibility(View.VISIBLE);
                    }
                });
            });
        }

        if (btnReset != null && user != null && user.getEmail() != null && tvStatus != null) {
            btnReset.setOnClickListener(v -> FirebaseAuth.getInstance().sendPasswordResetEmail(user.getEmail())
                    .addOnSuccessListener(unused -> {
                        if (!isAdded()) return;
                        tvStatus.setText("Password reset email sent to " + user.getEmail() + ".");
                        tvStatus.setBackgroundResource(R.drawable.bg_risk_low);
                        tvStatus.setTextColor(ContextCompat.getColor(requireContext(), R.color.risk_low_text));
                        tvStatus.setVisibility(View.VISIBLE);
                    })
                    .addOnFailureListener(e -> {
                        if (!isAdded()) return;
                        tvStatus.setText(e.getMessage() != null ? e.getMessage() : "Unable to send reset email.");
                        tvStatus.setBackgroundResource(R.drawable.bg_risk_high);
                        tvStatus.setTextColor(ContextCompat.getColor(requireContext(), R.color.risk_high_text));
                        tvStatus.setVisibility(View.VISIBLE);
                    }));
        }

        btnLogout.setOnClickListener(v -> {
            FirebaseAuth.getInstance().signOut();
            Intent intent = new Intent(getActivity(), LoginActivity.class);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            startActivity(intent);
        });

        ThemeHelper.applyToFragmentRoot(view, requireContext());
        return view;
    }
}
