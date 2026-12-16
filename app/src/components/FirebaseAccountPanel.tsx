import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import type { User } from 'firebase/auth';
import { firebaseConfig } from '../config/firebaseConfig';
import { apiClient } from '../services/apiClient';
import {
  checkFirebaseConnection,
  formatFirebaseAuthError,
  signInGuest,
  signInWithEmail,
  signOutUser,
  signUpWithEmail
} from '../services/firebaseService';
import { colors } from '../theme/theme';
import { useAppSettings } from '../context/AppSettingsContext';
import { useResponsiveLayout } from './UiComponents';

export function FirebaseAccountPanel({
  user,
  apiBaseUrl,
  onChangeApiBaseUrl
}: {
  user: User | null;
  apiBaseUrl: string;
  onChangeApiBaseUrl: (url: string) => void;
}) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { isDesktop } = useResponsiveLayout();
  const { theme } = useAppSettings();

  const runAuthAction = async (fn: () => Promise<unknown>, successMsg: string) => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      await fn();
      setMessage(successMsg);
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const [clientStatus, backendStatus] = await Promise.all([
        checkFirebaseConnection(),
        apiClient.getFirebaseStatus(apiBaseUrl).catch((err) => ({
          connected: false,
          projectId: firebaseConfig.projectId,
          message: err instanceof Error ? err.message : 'Backend unreachable'
        }))
      ]);
      if (clientStatus.connected && backendStatus.connected) {
        setMessage(`Client & Backend connected to Firestore (${firebaseConfig.projectId}).`);
      } else {
        setError(`Client: ${clientStatus.message} | Backend: ${backendStatus.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSyncToFirebase = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiClient.syncFirebase(apiBaseUrl);
      if (res.ok) {
        setMessage(
          `Synced ${res.syncedScans ?? 0} scans, ${res.syncedAssessments ?? 0} assessments, and ${res.syncedIncidents ?? 0} incidents to Firestore.`
        );
      } else {
        setError(res.message || 'Firestore sync failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Firestore sync failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.panel,
        { backgroundColor: theme.navyLight, borderBottomColor: theme.slate },
        isDesktop && styles.panelDesktop
      ]}
    >
      <Text style={styles.sectionTitle}>
        Firebase Project: {firebaseConfig.projectId} | Android: {firebaseConfig.androidClient.packageName}
      </Text>

      <View style={isDesktop ? styles.desktopGrid : undefined}>
        <View style={isDesktop ? styles.desktopCol : undefined}>
          {user ? (
            <View style={styles.signedInRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.userText}>
                  Signed in: {user.isAnonymous ? `Guest (${user.uid.slice(0, 8)})` : user.displayName ? `${user.displayName} (${user.email})` : user.email}
                </Text>
                <Text style={styles.uidText}>UID: {user.uid}</Text>
              </View>
              <TouchableOpacity
                style={styles.signOutBtn}
                onPress={() => runAuthAction(signOutUser, 'Signed out.')}
                disabled={loading}
              >
                <Text style={styles.btnText}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Full name (for sign up)"
                  placeholderTextColor={colors.textMuted}
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email address"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password (6+ chars)"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                />
              </View>
              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => runAuthAction(() => signInWithEmail(email, password), 'Signed in!')}
                  disabled={loading || !email || !password}
                >
                  <Text style={styles.btnText}>Sign In</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={() => runAuthAction(() => signUpWithEmail(email, password, displayName), 'Account created & profile saved!')}
                  disabled={loading || !email || !password}
                >
                  <Text style={styles.btnText}>Create Account</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.guestBtn}
                  onPress={() => runAuthAction(signInGuest, 'Signed in as Guest!')}
                  disabled={loading}
                >
                  <Text style={styles.btnText}>Guest Login</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        <View style={isDesktop ? styles.desktopCol : undefined}>
          <Text style={styles.apiLabel}>Backend API URL (LAN IP for physical Android device):</Text>
          <TextInput
            style={[styles.input, { marginBottom: 8 }]}
            value={apiBaseUrl}
            onChangeText={onChangeApiBaseUrl}
            autoCapitalize="none"
            placeholder="http://localhost:4000/api"
          />
          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={handleTestConnection} disabled={loading}>
              <Text style={styles.btnText}>Test Firebase Connection</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.guestBtn} onPress={handleSyncToFirebase} disabled={loading}>
              <Text style={styles.btnText}>Sync Backend to Firestore</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {loading ? <ActivityIndicator color="#38BDF8" style={{ marginTop: 6 }} /> : null}
      {message ? <Text style={styles.okText}>{message}</Text> : null}
      {error ? <Text style={styles.errText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.navyLight,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate
  },
  panelDesktop: {
    paddingHorizontal: 28,
    paddingVertical: 16
  },
  desktopGrid: {
    flexDirection: 'row',
    gap: 20,
    alignItems: 'flex-start'
  },
  desktopCol: {
    flex: 1,
    minWidth: 0
  },
  sectionTitle: { color: '#38BDF8', fontSize: 11, fontWeight: '700', marginBottom: 8 },
  signedInRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  userText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  uidText: { color: '#94A3B8', fontSize: 11 },
  inputRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    color: colors.textPrimary
  },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  primaryBtn: { backgroundColor: colors.accent, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  secondaryBtn: { backgroundColor: colors.slate, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  guestBtn: { backgroundColor: '#0F766E', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  signOutBtn: { backgroundColor: colors.critical, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  btnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  okText: { color: '#6EE7B7', fontSize: 12, marginBottom: 6 },
  errText: { color: '#FCA5A5', fontSize: 12, marginBottom: 6 },
  apiLabel: { color: '#CBD5E1', fontSize: 11, marginTop: 4, marginBottom: 4 }
});
