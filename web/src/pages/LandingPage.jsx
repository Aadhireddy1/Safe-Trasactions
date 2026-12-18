import React from 'react';
import {
  Shield,
  Link2,
  Activity,
  History,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  Lock,
  AlertTriangle,
  Palette
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export function LandingPage({ onGetStarted, onOpenAuth }) {
  const { prefs, theme, setThemeId } = useSettings();
  const toggleTheme = () => {
    setThemeId(prefs.themeId === 'midnight_dark' ? 'ocean_light' : 'midnight_dark');
  };
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Navigation Bar */}
      <header className="bg-navy-900/95 backdrop-blur border-b border-navy-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyber-blue to-cyber-teal flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-white font-extrabold tracking-tight text-sm sm:text-base">
                UPI SECURITY ASSESSMENT SYSTEM
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#awareness" className="hover:text-white transition-colors">
              Awareness
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              title={`Switch Theme (${theme.name})`}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-800 border border-navy-700 text-xs font-semibold text-slate-200 hover:text-white transition-colors"
            >
              <Palette className="w-3.5 h-3.5 text-cyber-teal" />
              <span>{theme.isDark ? 'Dark' : 'Light'}</span>
            </button>
            <button
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 text-sm font-semibold text-slate-200 hover:text-white transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={onGetStarted}
              className="px-4 py-2 rounded-xl bg-cyber-blue hover:bg-sky-400 text-white text-sm font-bold shadow-sm transition-all flex items-center gap-1.5"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-navy-900 text-white py-16 sm:py-24 border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-navy-800 border border-navy-700 text-cyber-teal text-xs font-bold uppercase tracking-wider">
              <Lock className="w-3.5 h-3.5" />
              <span>Fintech Cybersecurity Platform</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Intelligent Platform for Detecting &amp; Preventing{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyber-blue to-cyber-teal">
                UPI Payment Fraud
              </span>
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl">
              Inspect suspicious payment URLs, verify UPI Virtual Payment Addresses (VPAs), decode QR codes, and assess high-risk transaction patterns with transparent 0–100 risk scoring.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={onGetStarted}
                className="px-6 py-3.5 rounded-xl bg-cyber-blue hover:bg-sky-400 text-white font-bold text-sm shadow-lg shadow-sky-500/20 flex items-center gap-2 transition-all"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                className="px-6 py-3.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-navy-700 text-white font-semibold text-sm transition-all"
              >
                Create Account
              </button>
            </div>

            <div className="flex items-start gap-2.5 pt-2 text-xs text-slate-400">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Educational security assessment tool, not a live banking fraud detection service. Never enter real UPI PINs or OTPs.
              </span>
            </div>
          </div>

          {/* Security Illustration Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-navy-800 border border-navy-700 p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-navy-700 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-cyber-teal/20 text-cyber-teal flex items-center justify-center">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Risk Engine Preview</p>
                    <p className="text-[11px] text-slate-400">Prototype Rule-Based Thresholds</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300">
                  Firebase Cloud Ready
                </span>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-navy-900 border border-navy-700 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-emerald-400">LOW RISK (0–29)</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">No basic warning pattern detected</p>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                </div>

                <div className="p-3.5 rounded-xl bg-navy-900 border border-navy-700 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-amber-400">MEDIUM RISK (30–64)</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Verify domain &amp; beneficiary before proceeding</p>
                  </div>
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                </div>

                <div className="p-3.5 rounded-xl bg-navy-900 border border-navy-700 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-red-400">HIGH RISK (65–100)</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Stop and independently verify the request</p>
                  </div>
                  <Shield className="w-5 h-5 text-red-400" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section id="features" className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-cyber-blue">Capabilities</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-2">
            Built for Proactive Payment Safety
          </h2>
          <p className="text-slate-600 text-sm mt-2">
            Unified React web dashboard and native Java Android app backed by Firebase Authentication, Firestore, Storage, and Cloud Functions.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Link2,
              title: 'UPI URL & QR Scanner',
              desc: 'Checks HTTPS transport, punycode domains, embedded credentials, IP URLs, shorteners, and scam keywords.'
            },
            {
              icon: Activity,
              title: 'Transaction Risk Engine',
              desc: 'Evaluates transaction amount, new payee status, unknown contacts, urgency pressure, and collect traps.'
            },
            {
              icon: History,
              title: 'Private History & Charts',
              desc: 'Track personal assessments over time with Recharts visualizations and JSON/CSV report exports.'
            },
            {
              icon: BookOpen,
              title: 'Fraud Awareness Hub',
              desc: 'Interactive guides covering QR scams, fake KYC links, OTP theft, and safe UPI transaction habits.'
            }
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="cyber-card p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-cyber-blue flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-navy-900">{feat.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-cyber-teal">Workflow</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-2">
              How Assessment Works
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Authenticate Securely', text: 'Sign in with Firebase Authentication to isolate your private assessment records.' },
              { step: '02', title: 'Submit URL or Scenario', text: 'Paste a suspicious payment URL, QR image, VPA, or enter demo transaction context.' },
              { step: '03', title: 'Risk Engine Analysis', text: 'Cloud Functions / rule engine inspect phishing signals and compute a 0–100 score.' },
              { step: '04', title: 'Review & Save Report', text: 'View transparent risk reasons, recommended actions, and history in Firestore.' }
            ].map((item) => (
              <div key={item.step} className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-xs font-extrabold text-cyber-blue">{item.step}</span>
                <h3 className="text-base font-bold text-navy-900 mt-2">{item.title}</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Awareness Highlights */}
      <section id="awareness" className="py-16 max-w-7xl mx-auto px-4 sm:px-8 w-full">
        <div className="rounded-2xl bg-navy-900 text-white p-8 sm:p-10 grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold">Golden Rules of Safe UPI Usage</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Most UPI scams rely on social engineering rather than breaking bank cryptography. Understanding warning signals stops fraud before money leaves your account.
            </p>
            <button
              onClick={onGetStarted}
              className="px-5 py-2.5 rounded-xl bg-cyber-teal hover:bg-teal-400 text-navy-950 font-bold text-sm transition-colors"
            >
              Open Security Platform
            </button>
          </div>
          <ul className="space-y-3 text-sm text-slate-200">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-cyber-teal shrink-0 mt-0.5" />
              <span>You NEVER need to enter your UPI PIN or scan a QR code to receive money.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-cyber-teal shrink-0 mt-0.5" />
              <span>Never trust customer-care numbers found on unverified search results or SMS links.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-cyber-teal shrink-0 mt-0.5" />
              <span>Verify the registered beneficiary name inside your official UPI app before authorizing.</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-navy-950 text-slate-400 py-8 border-t border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p className="font-semibold text-slate-300">
            UPI Security Assessment System • React.js + Native Java Android + Firebase
          </p>
          <p>Educational risk assessment prototype. Not affiliated with NPCI or any bank.</p>
        </div>
      </footer>
    </div>
  );
}
