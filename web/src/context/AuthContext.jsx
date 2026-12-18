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

const FIRESTORE_TIMEOUT_MS = 4500;

function withTimeout(promise, ms = FIRESTORE_TIMEOUT_MS, label = 'Request timed out') {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label)), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function ensureUserDoc(user, displayNameOverride) {
  const fallbackProfile = {
    uid: user.uid,
    email: user.email || '',
    displayName: displayNameOverride || user.displayName || 'UPI Shield User',
    phone: '',
    notes: '',
    role: 'user'
  };
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await withTimeout(getDoc(userRef), FIRESTORE_TIMEOUT_MS, 'Profile fetch timed out');
    if (snap.exists()) {
      await updateDoc(userRef, {
        email: user.email || snap.data().email || '',
        lastPlatform: 'web',
        lastLoginAt: serverTimestamp()
      }).catch(() => null);
      return snap.data();
    }
    const newProfile = {
      ...fallbackProfile,
      lastPlatform: 'web',
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp()
    };
    await setDoc(userRef, newProfile);
    return {
      ...fallbackProfile,
      createdAt: new Date().toISOString()
    };
  } catch {
    return fallbackProfile;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const suppressAuthRef = useRef(false);

  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 1500);
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      clearTimeout(safetyTimer);
      if (suppressAuthRef.current) {
        return;
      }
      setUser(firebaseUser);
      if (firebaseUser) {
        setIsDemoMode(false);
        setProfile((prev) => ({
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || prev?.displayName || 'UPI Shield User',
          role: prev?.role || 'user'
        }));
        setLoading(false);
        void ensureUserDoc(firebaseUser).then((userDoc) => {
          if (userDoc) setProfile(userDoc);
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => {
      clearTimeout(safetyTimer);
      unsub();
    };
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

  const updateUserDisplayName = async (newName, extra = {}) => {
    const clean = String(newName || '').trim();
    if (!clean) throw new Error('Display name cannot be empty.');
    const patch = {
      displayName: clean,
      ...(extra.phone !== undefined ? { phone: String(extra.phone || '').trim() } : {}),
      ...(extra.notes !== undefined ? { notes: String(extra.notes || '').trim() } : {}),
      lastPlatform: 'web'
    };
    if (isDemoMode) {
      setProfile((prev) => ({ ...(prev || {}), ...patch }));
      return;
    }
    if (!auth.currentUser) throw new Error('Not signed in.');
    await updateProfile(auth.currentUser, { displayName: clean });
    const userRef = doc(db, 'users', auth.currentUser.uid);
    await updateDoc(userRef, {
      ...patch,
      updatedAt: serverTimestamp()
    }).catch(() =>
      setDoc(userRef, {
        uid: auth.currentUser.uid,
        email: auth.currentUser.email || '',
        role: 'user',
        ...patch,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
    );
    setProfile((prev) => ({ ...(prev || {}), ...patch }));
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
