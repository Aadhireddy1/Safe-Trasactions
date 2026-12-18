import React, { useState } from 'react';
import {
  ShieldAlert,
  Link2,
  QrCode,
  KeyRound,
  PhoneOff,
  Users,
  CheckCircle2,
  BookOpen
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

const TOPICS = [
  {
    icon: Link2,
    title: 'UPI Phishing Attacks & Fake Payment Links',
    summary:
      'Attackers send SMS or WhatsApp links resembling bank KYC portals or cashback rewards to redirect users to malicious domains or collect prompts.',
    points: [
      'Reject shortened URLs (bit.ly, tinyurl) claiming urgent bank KYC updates.',
      'Check for typosquatted handles (@paytmm, @oksb1) and non-HTTPS domains.'
    ]
  },
  {
    icon: QrCode,
    title: 'QR-Code Payment Scams',
    summary:
      'Scammers send QR codes to marketplace sellers claiming scanning it will credit money into their bank account.',
    points: [
      'Scanning a UPI QR code and entering your PIN ALWAYS debits money.',
      'Never scan unknown QR stickers pasted over merchant standees without checking the payee name.'
    ]
  },
  {
    icon: KeyRound,
    title: 'OTP Fraud & Remote Screen-Sharing',
    summary:
      'Fraudsters ask victims to share SMS OTPs or install remote tools (AnyDesk, TeamViewer) disguised as bank support.',
    points: [
      'No bank or NPCI representative will ever ask for your UPI PIN or OTP.',
      'Uninstall any screen-sharing app before opening any banking application.'
    ]
  },
  {
    icon: Users,
    title: 'Social Engineering & Urgency Pressure',
    summary:
      'Artificial deadlines ("account blocked in 30 minutes") pressure victims into skipping verification.',
    points: [
      'Pause and independently call your bank via the official number printed on your debit card.',
      'Verify any payment request from friends/family through a direct voice call.'
    ]
  },
  {
    icon: PhoneOff,
    title: 'Fake Customer-Care Numbers',
    summary:
      'Fraudsters seed fake helpline numbers on search listings and social comments to intercept support requests.',
    points: [
      'Use only support channels inside your official banking/UPI application.',
      'Indian banks do not ask you to make "verification transfers" to activate support.'
    ]
  },
  {
    icon: CheckCircle2,
    title: 'Safe UPI Payment Practices',
    summary:
      'Consistent security hygiene reduces exposure to phishing, spoofing, and unauthorized transfers.',
    points: [
      'Enable biometric lock separate from your 6-digit UPI PIN.',
      'Set daily transaction limits and avoid transacting on open public Wi-Fi.'
    ]
  }
];

const QUIZ = [
  {
    id: 'q1',
    question: 'Someone sends a QR code saying "Scan and enter UPI PIN to receive Rs 3,000 refund." What is true?',
    options: [
      'Scanning and entering a UPI PIN always sends/debits money, never receives it',
      'Entering a PIN works for refunds under Rs 5,000',
      'It is safe if the message includes a bank logo'
    ],
    answer: 0
  },
  {
    id: 'q2',
    question: 'Which indicator strongly suggests a phishing payment URL?',
    options: [
      'Official HTTPS bank portal reached from the banking app',
      'http:// link with embedded credentials or bit.ly shortener mentioning urgent KYC',
      'Checking beneficiary name before tapping Pay'
    ],
    answer: 1
  }
];

export function AwarenessPage() {
  const { t } = useSettings();
  const [selected, setSelected] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const correctCount = QUIZ.filter((q) => selected[q.id] === q.answer).length;

  return (
    <div className="space-y-6">
      <div className="cyber-card p-6 bg-navy-900 text-white border-navy-800 flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-cyber-blue/20 text-cyber-blue flex items-center justify-center shrink-0">
          <BookOpen className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-lg font-extrabold">{t.navAwareness}</h3>
          <p className="text-xs text-slate-300 mt-1">
            Learn how attackers exploit phishing links, QR codes, OTP theft, and social engineering — and how to prevent them.
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {TOPICS.map((topic) => {
          const Icon = topic.icon;
          return (
            <div key={topic.title} className="cyber-card p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-cyber-blue flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-extrabold text-navy-900">{topic.title}</h4>
              <p className="text-xs text-slate-600 leading-relaxed">{topic.summary}</p>
              <ul className="space-y-1.5 pt-1 text-xs text-slate-700 list-disc pl-4">
                {topic.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="cyber-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-base font-extrabold text-navy-900">Quick Readiness Self-Check</h4>
            <p className="text-xs text-slate-500">Test your ability to spot common UPI social-engineering traps</p>
          </div>
          {submitted && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Score: {correctCount} / {QUIZ.length}
            </span>
          )}
        </div>

        <div className="space-y-4">
          {QUIZ.map((q) => (
            <div key={q.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <p className="text-xs font-bold text-navy-900">{q.question}</p>
              <div className="space-y-2">
                {q.options.map((opt, idx) => {
                  const chosen = selected[q.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelected((prev) => ({ ...prev, [q.id]: idx }))}
                      className={`w-full text-left px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
                        chosen
                          ? 'bg-navy-900 text-white border-navy-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-cyber-blue'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSubmitted(true)}
          className="px-5 py-2.5 rounded-xl bg-cyber-blue hover:bg-sky-500 text-white text-xs font-bold"
        >
          Check Answers
        </button>
      </div>
    </div>
  );
}
