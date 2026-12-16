import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useAppSettings } from '../context/AppSettingsContext';
import { useResponsiveLayout } from '../components/UiComponents';

export function LandingPageScreen({
  onGetStarted,
  onSignIn,
  onContinueDemo
}: {
  onGetStarted: () => void;
  onSignIn: () => void;
  onContinueDemo: () => void;
}) {
  const { theme } = useAppSettings();
  const { isDesktop } = useResponsiveLayout();

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Top Bar */}
      <View style={[styles.navbar, { backgroundColor: theme.navy, borderBottomColor: theme.navyLight }]}>
        <View style={styles.navInner}>
          <View style={styles.brandRow}>
            <View style={[styles.brandMark, { backgroundColor: theme.accent }]}>
              <Text style={styles.brandMarkText}>US</Text>
            </View>
            <View>
              <Text style={styles.brandTitle}>UPI Shield</Text>
              <Text style={styles.brandSub}>UPI Security Assessment System</Text>
            </View>
          </View>

          <View style={styles.navActions}>
            <TouchableOpacity style={styles.navSignInBtn} onPress={onSignIn}>
              <Text style={styles.navSignInText}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.navCtaBtn, { backgroundColor: theme.accent }]}
              onPress={onGetStarted}
            >
              <Text style={styles.navCtaText}>Get Started</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Hero Section */}
      <View style={[styles.heroSection, { backgroundColor: theme.navy, borderBottomColor: theme.navyLight }]}>
        <View style={[styles.heroInner, isDesktop && styles.heroInnerDesktop]}>
          <View style={[styles.heroCopy, isDesktop && { flex: 7 }]}>
            <View style={[styles.pillTag, { backgroundColor: theme.navyLight, borderColor: theme.slate }]}>
              <Text style={[styles.pillTagText, { color: theme.accent }]}>
                FINTECH CYBERSECURITY PLATFORM
              </Text>
            </View>

            <Text style={styles.heroTitle}>
              Intelligent Detection &amp; Prevention for UPI Payment Fraud
            </Text>

            <Text style={styles.heroDesc}>
              Inspect suspicious payment URLs, verify UPI IDs &amp; phone numbers, decode QR code images, and evaluate transaction fraud risk using transparent 0–100 scoring synced to Firebase.
            </Text>

            <View style={styles.heroButtons}>
              <TouchableOpacity
                style={[styles.primaryCta, { backgroundColor: theme.accent }]}
                onPress={onGetStarted}
              >
                <Text style={styles.primaryCtaText}>Get Started — Create Account</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.secondaryCta, { backgroundColor: theme.navyLight, borderColor: theme.slate }]}
                onPress={onSignIn}
              >
                <Text style={styles.secondaryCtaText}>Sign In</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.demoCta, { borderColor: theme.accent }]}
                onPress={onContinueDemo}
              >
                <Text style={[styles.demoCtaText, { color: theme.accent }]}>Try Demo Mode</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.disclaimerText}>
              Educational risk assessment tool — not a live banking fraud system. Never enter real UPI PINs or OTPs.
            </Text>
          </View>

          <View style={[styles.heroPreviewCard, isDesktop && { flex: 5 }, { backgroundColor: theme.navyLight, borderColor: theme.slate }]}>
            <Text style={[styles.previewEyebrow, { color: theme.accent }]}>PROTOTYPE RISK THRESHOLDS</Text>
            <Text style={styles.previewHeading}>Transparent Classification Scale</Text>

            <View style={[styles.tierRow, { backgroundColor: theme.navy, borderColor: theme.safe }]}>
              <View style={[styles.tierBadge, { backgroundColor: theme.safeBg }]}>
                <Text style={[styles.tierBadgeText, { color: theme.safe }]}>0–29</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.tierTitle, { color: theme.safe }]}>LOW RISK</Text>
                <Text style={styles.tierDesc}>No basic warning pattern detected.</Text>
              </View>
            </View>

            <View style={[styles.tierRow, { backgroundColor: theme.navy, borderColor: theme.medium }]}>
              <View style={[styles.tierBadge, { backgroundColor: theme.mediumBg }]}>
                <Text style={[styles.tierBadgeText, { color: theme.medium }]}>30–64</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.tierTitle, { color: theme.medium }]}>MEDIUM RISK</Text>
                <Text style={styles.tierDesc}>Verify domain, VPA &amp; payee before proceeding.</Text>
              </View>
            </View>

            <View style={[styles.tierRow, { backgroundColor: theme.navy, borderColor: theme.critical }]}>
              <View style={[styles.tierBadge, { backgroundColor: theme.criticalBg }]}>
                <Text style={[styles.tierBadgeText, { color: theme.critical }]}>65–100</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.tierTitle, { color: theme.critical }]}>HIGH RISK</Text>
                <Text style={styles.tierDesc}>Stop and independently verify the request.</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Main Content Sections */}
      <View style={styles.mainContainer}>
        {/* Key Features */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionEyebrow, { color: theme.accentDark }]}>CORE MODULES</Text>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Complete Fraud Assessment Workflow
          </Text>

          <View style={[styles.cardsGrid, isDesktop && styles.cardsGridDesktop]}>
            {[
              {
                badge: 'QR & URL',
                title: 'UPI URL, VPA, Phone & QR Scanner',
                desc: 'Detects non-HTTPS links, embedded credentials, punycode lookalikes, shorteners, typosquatted handles, and decodes QR images locally.'
              },
              {
                badge: 'RISK',
                title: 'Transaction Risk Engine',
                desc: 'Evaluates transaction amount anomalies, new or unknown payees, urgency pressure, OTP traps, and active screen sharing.'
              },
              {
                badge: 'CLOUD',
                title: 'Firebase Sync & History',
                desc: 'Stores scan reports, transaction evaluations, and evidence files under your Firebase user profile with JSON/CSV export.'
              },
              {
                badge: 'LEARN',
                title: 'Security Awareness & Quiz',
                desc: 'Educates users on QR scams, collect lures, fake customer-care numbers, and safe UPI transaction habits.'
              }
            ].map((item) => (
              <View
                key={item.title}
                style={[styles.featureCard, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <View style={[styles.featureBadge, { backgroundColor: theme.tabActiveBg }]}>
                  <Text style={[styles.featureBadgeText, { color: theme.accentDark }]}>{item.badge}</Text>
                </View>
                <Text style={[styles.featureTitle, { color: theme.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.featureDesc, { color: theme.textSecondary }]}>{item.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* How It Works */}
        <View style={[styles.stepsBanner, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.sectionEyebrow, { color: theme.accentDark }]}>HOW IT WORKS</Text>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary, marginBottom: 14 }]}>
            From Sign Up to Security Report in 4 Steps
          </Text>

          <View style={[styles.stepsGrid, isDesktop && styles.stepsGridDesktop]}>
            {[
              { num: '01', title: 'Sign Up or Sign In', body: 'Authenticate with Firebase to protect your assessment logs.' },
              { num: '02', title: 'Submit Input', body: 'Upload a QR image or enter a URL, VPA, phone number, or transaction scenario.' },
              { num: '03', title: 'Risk Scoring', body: 'Security engine inspects phishing & fraud indicators on a 0–100 scale.' },
              { num: '04', title: 'Review & Export', body: 'Inspect actionable guidance, Firestore history, and downloadable reports.' }
            ].map((step) => (
              <View
                key={step.num}
                style={[styles.stepCard, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}
              >
                <Text style={[styles.stepNum, { color: theme.accentDark }]}>{step.num}</Text>
                <Text style={[styles.stepTitle, { color: theme.textPrimary }]}>{step.title}</Text>
                <Text style={[styles.stepBody, { color: theme.textSecondary }]}>{step.body}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Bottom CTA */}
        <View style={[styles.bottomCta, { backgroundColor: theme.navy }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bottomCtaTitle}>Ready to inspect a suspicious UPI link or QR?</Text>
            <Text style={styles.bottomCtaSub}>
              Create your account or sign in to access the full UPI Security Assessment Dashboard.
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.primaryCta, { backgroundColor: theme.accent }]}
            onPress={onGetStarted}
          >
            <Text style={styles.primaryCtaText}>Enter Sign Up / Login</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Footer */}
      <View style={[styles.footer, { backgroundColor: theme.navyLight, borderTopColor: theme.slate }]}>
        <Text style={styles.footerText}>
          UPI Shield • UPI Security Assessment System • Educational Cybersecurity Platform
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  navbar: {
    borderBottomWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 20
  },
  navInner: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  brandMarkText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  brandTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  brandSub: { color: '#94A3B8', fontSize: 11 },
  navActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navSignInBtn: { paddingHorizontal: 12, paddingVertical: 8 },
  navSignInText: { color: '#E2E8F0', fontSize: 13, fontWeight: '700' },
  navCtaBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9 },
  navCtaText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  heroSection: {
    borderBottomWidth: 1,
    paddingVertical: 40,
    paddingHorizontal: 20
  },
  heroInner: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    gap: 28
  },
  heroInnerDesktop: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  heroCopy: { gap: 14 },
  pillTag: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5
  },
  pillTagText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    lineHeight: 38
  },
  heroDesc: {
    color: '#CBD5E1',
    fontSize: 15,
    lineHeight: 22
  },
  heroButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4
  },
  primaryCta: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10
  },
  primaryCtaText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  secondaryCta: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1
  },
  secondaryCtaText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  demoCta: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1
  },
  demoCtaText: { fontSize: 13, fontWeight: '700' },
  disclaimerText: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 4
  },
  heroPreviewCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    gap: 10
  },
  previewEyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  previewHeading: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', marginBottom: 4 },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12
  },
  tierBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8
  },
  tierBadgeText: { fontSize: 12, fontWeight: '900' },
  tierTitle: { fontSize: 12, fontWeight: '800' },
  tierDesc: { color: '#CBD5E1', fontSize: 11, marginTop: 2 },
  mainContainer: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    padding: 20,
    gap: 24
  },
  sectionBlock: { gap: 8 },
  sectionEyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 0.9 },
  sectionTitle: { fontSize: 22, fontWeight: '800', marginBottom: 8 },
  cardsGrid: { gap: 12 },
  cardsGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap'
  },
  featureCard: {
    flex: 1,
    minWidth: 240,
    borderWidth: 1,
    borderRadius: 14,
    padding: 18,
    gap: 8
  },
  featureBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6
  },
  featureBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  featureTitle: { fontSize: 15, fontWeight: '800' },
  featureDesc: { fontSize: 12, lineHeight: 18 },
  stepsBanner: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 20
  },
  stepsGrid: { gap: 12 },
  stepsGridDesktop: {
    flexDirection: 'row'
  },
  stepCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 4
  },
  stepNum: { fontSize: 12, fontWeight: '900' },
  stepTitle: { fontSize: 14, fontWeight: '800' },
  stepBody: { fontSize: 12, lineHeight: 17 },
  bottomCta: {
    borderRadius: 16,
    padding: 24,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16
  },
  bottomCtaTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  bottomCtaSub: { color: '#CBD5E1', fontSize: 13, marginTop: 4 },
  footer: {
    marginTop: 'auto',
    borderTopWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center'
  },
  footerText: { color: '#94A3B8', fontSize: 11 }
});
