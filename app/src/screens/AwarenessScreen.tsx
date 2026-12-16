import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { apiClient, AwarenessResponse } from '../services/apiClient';
import { dataSyncService } from '../services/dataSyncService';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  PageIntroBanner,
  ProgressBar,
  ResponsiveColumns,
  RiskBadge,
  SectionCard,
  useResponsiveLayout
} from '../components/UiComponents';
import { colors } from '../theme/theme';

export function AwarenessScreen({
  apiBaseUrl,
  onMutated
}: {
  apiBaseUrl: string;
  onMutated: () => void;
}) {
  const [data, setData] = useState<AwarenessResponse | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<{
    correctCount: number;
    totalQuestions: number;
    scorePercent: number;
    details: Array<{
      id: string;
      selectedIndex: number | null;
      correctIndex: number;
      isCorrect: boolean;
      explanation: string;
    }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const { isDesktop } = useResponsiveLayout();
  const { theme, t } = useAppSettings();

  const loadAwareness = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dataSyncService.loadAwareness(apiBaseUrl);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load awareness catalog.');
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    loadAwareness();
  }, [loadAwareness]);

  const handleToggleChecklist = async (id: string, completed: boolean) => {
    setSyncNote(null);
    try {
      const res = await dataSyncService.toggleChecklist(apiBaseUrl, id, completed);
      setData((prev) => (prev ? { ...prev, checklist: res.checklist } : prev));
      setSyncNote(res.firebase.message);
      onMutated();
    } catch (err) {
      setSyncNote(err instanceof Error ? err.message : 'Could not update checklist item.');
    }
  };

  const handleSubmitQuiz = async () => {
    setQuizError(null);
    if (!data) return;
    if (Object.keys(answers).length === 0) {
      setQuizError('Select at least one answer before checking your score.');
      return;
    }
    setSubmittingQuiz(true);
    try {
      const res = await apiClient.submitQuiz(apiBaseUrl, answers);
      setQuizResult(res);
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Failed to evaluate quiz.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleResetQuiz = () => {
    setAnswers({});
    setQuizResult(null);
    setQuizError(null);
  };

  if (loading && !data) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="large" color={theme.accent} />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading Cyber Defense Modules...</Text>
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <Text style={[styles.errorText, { color: theme.critical }]}>{error}</Text>
        <TouchableOpacity style={[styles.retryBtn, { backgroundColor: theme.accent }]} onPress={loadAwareness}>
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!data) return null;

  const doneCount = data.checklist.filter((c) => c.completed).length;
  const checklistPct = data.checklist.length ? Math.round((doneCount / data.checklist.length) * 100) : 0;
  const answeredCount = Object.keys(answers).length;

  const checklistCard = (
    <SectionCard
      title="MFA & Device Security Hygiene Checklist"
      subtitle={`Toggle safeguards enabled on your smartphone and UPI app${syncNote ? ` • ${syncNote}` : ''}`}
    >
      <ProgressBar
        label={`${doneCount} of ${data.checklist.length} safeguards active`}
        value={checklistPct}
        barColor={checklistPct >= 80 ? theme.safe : theme.medium}
      />
      {data.checklist.map((item) => (
        <View key={item.id} style={[styles.checkRow, { borderBottomColor: theme.border }]}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={[styles.checkCategory, { color: theme.accent }]}>{item.category}</Text>
            <Text style={[styles.checkLabel, { color: theme.textPrimary }]}>{item.label}</Text>
          </View>
          <Switch
            value={item.completed}
            onValueChange={(val) => handleToggleChecklist(item.id, val)}
            trackColor={{ false: '#CBD5E1', true: '#6EE7B7' }}
            thumbColor={item.completed ? theme.safe : '#F8FAFC'}
          />
        </View>
      ))}
    </SectionCard>
  );

  const guidesCard = (
    <SectionCard title="UPI Cyber Defense Guides" subtitle="Core protection pillars from the security assessment study">
      {data.modules.map((mod) => (
        <View
          key={mod.id}
          style={[styles.moduleCard, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}
        >
          <Text style={[styles.modCategory, { color: theme.accent }]}>{mod.category}</Text>
          <Text style={[styles.modTitle, { color: theme.textPrimary }]}>{mod.title}</Text>
          <Text style={[styles.modSummary, { color: theme.textSecondary }]}>{mod.summary}</Text>
          {mod.keyTakeaways.map((tip) => (
            <Text key={tip} style={[styles.tipText, { color: theme.textPrimary }]}>
              • {tip}
            </Text>
          ))}
        </View>
      ))}
    </SectionCard>
  );

  const quizCard = (
    <SectionCard
      title="Phishing & OTP Fraud Readiness Quiz"
      subtitle={`${answeredCount} of ${data.quiz.length} questions answered`}
    >
      {data.quiz.map((q, idx) => {
        const detail = quizResult?.details.find((d) => d.id === q.id);
        return (
          <View key={q.id} style={[styles.quizBlock, { borderBottomColor: theme.border }]}>
            <Text style={[styles.qTitle, { color: theme.textPrimary }]}>
              {idx + 1}. {q.question}
            </Text>
            {q.options.map((opt, optIdx) => {
              const selected = answers[q.id] === optIdx;
              const isCorrectOption = detail && detail.correctIndex === optIdx;
              return (
                <TouchableOpacity
                  key={opt}
                  style={[
                    styles.optBtn,
                    { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
                    selected && { backgroundColor: theme.navy, borderColor: theme.accent },
                    isCorrectOption && !selected && { borderColor: theme.safe, borderWidth: 2 }
                  ]}
                  onPress={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                >
                  <View
                    style={[
                      styles.optBadge,
                      { backgroundColor: selected ? theme.accent : theme.card, borderColor: theme.border }
                    ]}
                  >
                    <Text style={[styles.optBadgeText, { color: selected ? '#FFFFFF' : theme.textSecondary }]}>
                      {String.fromCharCode(65 + optIdx)}
                    </Text>
                  </View>
                  <Text style={[styles.optText, { flex: 1, color: theme.textPrimary }, selected && styles.optTextSelected]}>
                    {opt}
                    {isCorrectOption ? ' ✓' : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {detail ? (
              <View
                style={[
                  styles.feedbackBox,
                  { backgroundColor: detail.isCorrect ? theme.safeBg : theme.criticalBg }
                ]}
              >
                <Text style={[styles.feedbackTitle, { color: theme.textPrimary }]}>
                  {detail.isCorrect ? 'Correct' : 'Needs Review'}
                </Text>
                <Text style={[styles.feedbackText, { color: theme.textSecondary }]}>{detail.explanation}</Text>
              </View>
            ) : null}
          </View>
        );
      })}

      {quizError ? <Text style={[styles.errorText, { color: theme.critical, marginBottom: 10 }]}>{quizError}</Text> : null}

      <View style={styles.quizActions}>
        <TouchableOpacity
          style={[styles.submitBtn, { flex: 1, backgroundColor: theme.accentDark }]}
          onPress={handleSubmitQuiz}
          disabled={submittingQuiz}
        >
          {submittingQuiz ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitBtnText}>{t.checkQuizScore}</Text>
          )}
        </TouchableOpacity>
        {answeredCount > 0 || quizResult ? (
          <TouchableOpacity
            style={[styles.resetQuizBtn, { borderColor: theme.border, backgroundColor: theme.surfaceMuted }]}
            onPress={handleResetQuiz}
          >
            <Text style={[styles.resetQuizText, { color: theme.textPrimary }]}>Reset</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {quizResult ? (
        <View style={[styles.scoreResult, { backgroundColor: theme.navy }]}>
          <Text style={styles.scoreResultText}>
            Score: {quizResult.correctCount} / {quizResult.totalQuestions} ({quizResult.scorePercent}%)
          </Text>
        </View>
      ) : null}
    </SectionCard>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
    >
      <PageIntroBanner
        eyebrow="USER HYGIENE & SCAM DEFENSE"
        title="Security Hygiene Checklist & Scam Readiness Lab"
        subtitle="Audit smartphone/UPI safeguards, review cyber defense best practices, and test phishing/OTP fraud detection readiness."
        rightSlot={
          <RiskBadge level={checklistPct >= 80 ? 'LOW' : 'MEDIUM'} label={`Hygiene ${checklistPct}%`} />
        }
      />
      <ResponsiveColumns
        leftFlex={1}
        rightFlex={1.05}
        left={
          <View>
            {checklistCard}
            {guidesCard}
          </View>
        }
        right={quizCard}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  contentDesktop: { padding: 24, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { marginTop: 10, fontSize: 13 },
  errorText: { fontSize: 13, textAlign: 'center', marginBottom: 10 },
  retryBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
  retryBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  checkCategory: { fontSize: 10, fontWeight: '700', color: colors.accentDark, textTransform: 'uppercase' },
  checkLabel: { fontSize: 13, color: colors.textPrimary, marginTop: 2 },
  moduleCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border
  },
  modCategory: { fontSize: 10, fontWeight: '700', color: colors.accentDark, textTransform: 'uppercase' },
  modTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginTop: 2 },
  modSummary: { fontSize: 12, color: colors.textSecondary, marginTop: 4, marginBottom: 6 },
  tipText: { fontSize: 12, color: colors.textPrimary, marginBottom: 3 },
  quizBlock: { marginBottom: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  qTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 },
  optBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 10,
    marginBottom: 7,
    backgroundColor: '#F8FAFC'
  },
  optBadge: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  optBadgeText: { fontSize: 11, fontWeight: '800' },
  optText: { fontSize: 12, color: colors.textPrimary },
  optTextSelected: { color: '#fff', fontWeight: '600' },
  feedbackBox: { marginTop: 6, padding: 10, borderRadius: 8 },
  feedbackTitle: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  feedbackText: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  quizActions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  submitBtn: { backgroundColor: colors.accentDark, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  resetQuizBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12 },
  resetQuizText: { fontSize: 13, fontWeight: '700' },
  scoreResult: { marginTop: 12, padding: 12, backgroundColor: colors.navy, borderRadius: 10, alignItems: 'center' },
  scoreResultText: { color: '#fff', fontWeight: '800', fontSize: 15 }
});
