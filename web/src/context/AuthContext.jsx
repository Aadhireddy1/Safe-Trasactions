import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  auth,
  db,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  onAuthStateChanged,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp
} from '../firebase/config';

const AuthContext = createContext(null);

export function formatFirebaseError(err) {
  const code = err?.code || '';
  if (code === 'auth/admin-restricted-operation' || code === 'auth/operation-not-allowed') {
    return 'Enable Email/Password authentication inside Firebase Console -> Authentication -> Sign-in method (or use Offline Evaluation Mode below).';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email address or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists.';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters.';
  }
  return err?.message || 'Authentication failed.';
}

async function ensureUserDoc(user, displayNameOverride) {
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      await setDoc(
        userRef,
        {
          email: user.email || snap.data().email || '',
          lastLoginAt: serverTimestamp()
        },
        { merge: true }
      ).catch(() => null);
      return snap.data();
    }
    const newProfile = {
      uid: user.uid,
      email: user.email || '',
      displayName: displayNameOverride || user.displayName || 'UPI Shield User',
      role: 'user',
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp()
    };
    await setDoc(userRef, newProfile);
    return {
      ...newProfile,
      createdAt: new Date().toISOString()
    };
  } catch {
    return {
      uid: user.uid,
      email: user.email || '',
      displayName: displayNameOverride || user.displayName || 'UPI Shield User',
      role: 'user'
    };
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const suppressAuthRef = useRef(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (suppressAuthRef.current) {
        return;
      }
      setUser(firebaseUser);
      if (firebaseUser) {
        setIsDemoMode(false);
        const userDoc = await ensureUserDoc(firebaseUser);
        setProfile(userDoc);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const login = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const userDoc = await ensureUserDoc(cred.user);
    setProfile(userDoc);
    return cred.user;
  };

  const register = async (email, password, displayName) => {
    suppressAuthRef.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName?.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
      await ensureUserDoc(cred.user, displayName?.trim());
      await signOut(auth);
      setUser(null);
      setProfile(null);
      return cred.user;
    } finally {
      suppressAuthRef.current = false;
    }
  };

  const resetPassword = async (email) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const updateUserDisplayName = async (newName) => {
    const clean = newName.trim();
    if (!clean) throw new Error('Display name cannot be empty.');
    if (isDemoMode) {
      setProfile((prev) => ({ ...(prev || {}), displayName: clean }));
      return;
    }
    if (!auth.currentUser) throw new Error('Not signed in.');
    await updateProfile(auth.currentUser, { displayName: clean });
    await updateDoc(doc(db, 'users', auth.currentUser.uid), { displayName: clean }).catch(() => null);
    setProfile((prev) => ({ ...(prev || {}), displayName: clean }));
  };

  const enterDemoMode = () => {
    setIsDemoMode(true);
    setProfile({
      uid: 'demo-local-user',
      email: 'student.demo@upishield.local',
      displayName: 'Evaluation User (Local Mode)',
      role: 'user',
      createdAt: new Date().toISOString()
    });
  };

  const logout = async () => {
    setIsDemoMode(false);
    setProfile(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isDemoMode,
        isAuthenticated: Boolean(user || isDemoMode),
        isAdmin: profile?.role === 'admin',
        login,
        register,
        resetPassword,
        updateUserDisplayName,
        enterDemoMode,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
