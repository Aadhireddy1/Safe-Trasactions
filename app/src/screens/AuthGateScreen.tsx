import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import {
  formatFirebaseAuthError,
  signInGuest,
  signInWithEmail,
  signUpWithEmail
} from '../services/firebaseService';
import { useAppSettings } from '../context/AppSettingsContext';
import { useResponsiveLayout } from '../components/UiComponents';

export function AuthGateScreen({
  initialMode = 'LOGIN',
  onBackToLanding,
  onContinueDemo
}: {
  initialMode?: 'LOGIN' | 'REGISTER';
  onBackToLanding?: () => void;
  onContinueDemo: () => void;
}) {
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const { theme } = useAppSettings();
  const { isDesktop } = useResponsiveLayout();

  const handleSubmit = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Enter both your email address and password.');
      return;
    }
    if (mode === 'REGISTER' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === 'REGISTER') {
        await signUpWithEmail(cleanEmail, password, displayName);
        setPassword('');
        setMode('LOGIN');
        setNotice('Account created successfully! Please sign in with your email and password to enter the application.');
      } else {
        await signInWithEmail(cleanEmail, password);
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInGuest();
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.scrollContent}
    >
      <View
        style={[
          styles.shell,
          isDesktop && styles.shellDesktop,
          { backgroundColor: theme.card, borderColor: theme.border }
        ]}
      >
        <View style={[styles.heroSide, { backgroundColor: theme.navy }]}>
          <View style={[styles.brandBadge, { backgroundColor: theme.accent }]}>
            <Text style={styles.brandBadgeText}>US</Text>
          </View>
          <Text style={styles.heroTitle}>UPI Shield</Text>
          <Text style={styles.heroSubtitle}>
            Security Assessment Platform for UPI Links, QR Codes, Phone Numbers &amp; Transaction Risk
          </Text>

          <View style={styles.featureList}>
            <View style={[styles.featureCard, { backgroundColor: theme.navyLight }]}>
              <Text style={styles.featureTitle}>URL, VPA, Phone &amp; QR Inspector</Text>
              <Text style={styles.featureDesc}>
                Detects phishing domains, punycode lookalikes, typosquatted handles, and malicious QR payloads.
              </Text>
            </View>
            <View style={[styles.featureCard, { backgroundColor: theme.navyLight }]}>
              <Text style={styles.featureTitle}>Transaction Risk Scoring (0–100)</Text>
              <Text style={styles.featureDesc}>
                Evaluates amount anomalies, unknown payees, urgency tactics, OTP traps, and remote-access flags.
              </Text>
            </View>
            <View style={[styles.featureCard, { backgroundColor: theme.navyLight }]}>
              <Text style={styles.featureTitle}>Unified Firebase Backend</Text>
              <Text style={styles.featureDesc}>
                Syncs user profiles, scan assessments, and evidence uploads across Web and Android.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.formSide}>
          {onBackToLanding ? (
            <TouchableOpacity style={styles.backLink} onPress={onBackToLanding}>
              <Text style={[styles.backLinkText, { color: theme.accentDark }]}>← Back to Home</Text>
            </TouchableOpacity>
          ) : null}
          <Text style={[styles.formHeading, { color: theme.textPrimary }]}>
            {mode === 'LOGIN' ? 'Sign in to your account' : 'Create a new account'}
          </Text>
          <Text style={[styles.formSub, { color: theme.textMuted }]}>
            Authenticate with Firebase to sync assessments, history, and reports under your profile.
          </Text>

          <View style={[styles.modeSwitch, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
            {(['LOGIN', 'REGISTER'] as const).map((tab) => {
              const active = mode === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  style={[
                    styles.modeBtn,
                    active && { backgroundColor: theme.navy }
                  ]}
                  onPress={() => {
                    setMode(tab);
                    setError(null);
                    setNotice(null);
                  }}
                >
                  <Text style={[styles.modeText, { color: active ? '#FFFFFF' : theme.textSecondary }]}>
                    {tab === 'LOGIN' ? 'Sign In' : 'Create Account'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {mode === 'REGISTER' ? (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>Full Name</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Enter your full name"
                placeholderTextColor={theme.textMuted}
              />
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Email Address</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Password</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
              value={password}
              onChangeText={setPassword}
              placeholder="Minimum 6 characters"
              placeholderTextColor={theme.textMuted}
              secureTextEntry
            />
          </View>

          {notice ? (
            <View style={[styles.noticeBox, { backgroundColor: theme.safeBg, borderColor: theme.safe }]}>
              <Text style={[styles.noticeText, { color: theme.safe }]}>{notice}</Text>
            </View>
          ) : null}

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: theme.criticalBg, borderColor: theme.critical }]}>
              <Text style={[styles.errorText, { color: theme.critical }]}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: theme.accentDark }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {mode === 'LOGIN' ? 'Sign In & Open Dashboard' : 'Register & Create Profile'}
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.altRow}>
            <TouchableOpacity
              style={[styles.secondaryBtn, { borderColor: theme.border, backgroundColor: theme.surfaceMuted }]}
              onPress={handleGuest}
              disabled={loading}
            >
              <Text style={[styles.secondaryBtnText, { color: theme.textPrimary }]}>Firebase Guest Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.secondaryBtn, { borderColor: theme.accent, backgroundColor: theme.tabActiveBg }]}
              onPress={onContinueDemo}
              disabled={loading}
            >
              <Text style={[styles.secondaryBtnText, { color: theme.accentDark }]}>Continue in Local Demo Mode</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  shell: {
    width: '100%',
    maxWidth: 960,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden'
  },
  shellDesktop: {
    flexDirection: 'row'
  },
  heroSide: {
    flex: 1,
    padding: 28,
    justifyContent: 'center'
  },
  brandBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14
  },
  brandBadgeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900'
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 6
  },
  heroSubtitle: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20
  },
  featureList: {
    gap: 10
  },
  featureCard: {
    borderRadius: 12,
    padding: 12
  },
  featureTitle: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 3
  },
  featureDesc: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 17
  },
  formSide: {
    flex: 1,
    padding: 28,
    justifyContent: 'center'
  },
  backLink: {
    alignSelf: 'flex-start',
    marginBottom: 10
  },
  backLinkText: {
    fontSize: 12,
    fontWeight: '700'
  },
  formHeading: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4
  },
  formSub: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16
  },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 4,
    gap: 6,
    marginBottom: 16
  },
  modeBtn: {
    flex: 1,
    borderRadius: 7,
    paddingVertical: 9,
    alignItems: 'center'
  },
  modeText: {
    fontSize: 13,
    fontWeight: '700'
  },
  fieldGroup: {
    marginBottom: 12
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12
  },
  noticeBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12
  },
  noticeText: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 17
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17
  },
  primaryBtn: {
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800'
  },
  altRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14
  },
  secondaryBtn: {
    flex: 1,
    minWidth: 140,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center'
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '700'
  }
});
