export interface ScanFinding {
  code: string;
  severity: 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  message: string;
}

export interface UploadedScanMeta {
  source: 'TEXT_INPUT' | 'QR_IMAGE';
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  dimensions?: string;
  storageUrl?: string;
}

export interface ScanRecord {
  id: string;
  input: string;
  inputType: string;
  riskScore: number;
  riskLevel: string;
  threatCategories: string[];
  findings: ScanFinding[];
  parsed: {
    vpa?: string;
    vpaUser?: string;
    pspHandle?: string;
    pspProvider?: string;
    isKnownPsp?: boolean;
    isPhoneMappedVpa?: boolean;
    payeeName?: string;
    amount?: number | null;
    currency?: string;
    note?: string;
    mode?: string;
    merchantCode?: string;
    transactionRef?: string;
    host?: string;
    protocol?: string;
    path?: string;
    extractedUrl?: string;
    decodedType?: string;
    phoneNumber?: string;
    normalizedPhone?: string;
    countryCode?: string;
    nationalNumber?: string;
    numberType?: string;
    upiNumberEligible?: boolean;
  };
  uploadedMeta?: UploadedScanMeta | null;
  safeToProceed?: boolean;
  recommendedAction?: string;
  createdAt: string;
}

export interface TransactionAssessment {
  id: string;
  payeeVpa: string;
  amount: number;
  baselineAvgAmount: number;
  transactionType: string;
  payeeTrust: string;
  networkType: string;
  authMethod: string;
  otpRequested?: boolean;
  urgencyPressure?: boolean;
  screenShareActive?: boolean;
  rootedDevice?: boolean;
  riskScore: number;
  riskLevel: string;
  protectionScore: number;
  recommendation: string;
  flags: string[];
  explanation?: string[];
  createdAt: string;
}

export interface IncidentRecord {
  id: string;
  title: string;
  category: string;
  vpaOrUrl: string;
  amountAtRisk: number;
  description: string;
  severity: string;
  status: string;
  reportedBy: string;
  evidenceUrl?: string;
  evidenceName?: string;
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  category: string;
  completed: boolean;
}

export interface DashboardMetricsResponse {
  project: {
    title: string;
    institution: string;
    studentName: string;
    projectGuide: string;
    registerNumber: string;
    methodologyStages: string[];
  };
  summary: {
    totalScans: number;
    totalAssessments: number;
    totalIncidents: number;
    threatsDetected: number;
    avgScanRisk: number;
    avgTxRisk: number;
    avgProtectionScore: number;
    hygienePercent: number;
  };
  attackBreakdown: Record<string, number>;
  protectionComparison: Array<{ label: string; accuracyScore: number }>;
  recentAlerts: Array<{
    id: string;
    source: string;
    label: string;
    riskScore: number;
    riskLevel: string;
    createdAt: string;
  }>;
}

export interface AwarenessResponse {
  modules: Array<{
    id: string;
    title: string;
    category: string;
    summary: string;
    keyTakeaways: string[];
  }>;
  quiz: Array<{
    id: string;
    question: string;
    options: string[];
  }>;
  checklist: ChecklistItem[];
}

const API_TIMEOUT_MS = 600;
const apiBackoffMap = new Map<string, number>();

async function requestJson<T>(baseUrl: string, path: string, options?: RequestInit): Promise<T> {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const now = Date.now();
  const blockedUntil = apiBackoffMap.get(cleanBase) || 0;
  if (path !== '/health' && now < blockedUntil) {
    throw new Error('Local API offline — using embedded security engine');
  }
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), API_TIMEOUT_MS) : null;
  try {
    const res = await fetch(`${cleanBase}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
      signal: controller ? controller.signal : undefined
    });
    apiBackoffMap.delete(cleanBase);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body.error || `Request failed with HTTP ${res.status}`);
    }
    return body as T;
  } catch (err) {
    if (err instanceof Error && (err.name === 'AbortError' || err.message.includes('Failed to fetch') || err.message.includes('NetworkError'))) {
      apiBackoffMap.set(cleanBase, Date.now() + 20000);
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export const apiClient = {
  getHealth: (baseUrl: string) => requestJson<{ status: string; dataMode: string }>(baseUrl, '/health'),
  getDashboardMetrics: (baseUrl: string) => requestJson<DashboardMetricsResponse>(baseUrl, '/dashboard/metrics'),
  getDashboardReport: (baseUrl: string) => requestJson<Record<string, unknown>>(baseUrl, '/dashboard/report'),
  scanUpi: (baseUrl: string, input: string, uploadedMeta?: UploadedScanMeta) =>
    requestJson<ScanRecord>(baseUrl, '/scan/upi', {
      method: 'POST',
      body: JSON.stringify({ input, uploadedMeta })
    }),
  getScanHistory: (baseUrl: string) => requestJson<{ items: ScanRecord[] }>(baseUrl, '/scan/history'),
  assessTransaction: (baseUrl: string, payload: Record<string, unknown>) =>
    requestJson<TransactionAssessment>(baseUrl, '/transactions/assess', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getTransactionHistory: (baseUrl: string) =>
    requestJson<{ items: TransactionAssessment[] }>(baseUrl, '/transactions/history'),
  getIncidents: (baseUrl: string) => requestJson<{ items: IncidentRecord[] }>(baseUrl, '/incidents'),
  createIncident: (baseUrl: string, payload: Record<string, unknown>) =>
    requestJson<IncidentRecord>(baseUrl, '/incidents', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  updateIncidentStatus: (baseUrl: string, id: string, status: string) =>
    requestJson<IncidentRecord>(baseUrl, `/incidents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),
  getAwareness: (baseUrl: string) => requestJson<AwarenessResponse>(baseUrl, '/awareness'),
  submitQuiz: (baseUrl: string, answers: Record<string, number>) =>
    requestJson<{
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
    }>(baseUrl, '/awareness/quiz', {
      method: 'POST',
      body: JSON.stringify({ answers })
    }),
  toggleChecklist: (baseUrl: string, id: string, completed: boolean) =>
    requestJson<{ checklist: ChecklistItem[] }>(baseUrl, '/awareness/checklist', {
      method: 'POST',
      body: JSON.stringify({ id, completed })
    }),
  getFirebaseStatus: (baseUrl: string) =>
    requestJson<{
      connected: boolean;
      projectId: string;
      checkedAt?: string | null;
      code?: string | null;
      message: string;
    }>(baseUrl, '/firebase/status'),
  syncFirebase: (baseUrl: string) =>
    requestJson<{
      ok: boolean;
      projectId: string;
      syncedScans?: number;
      syncedAssessments?: number;
      syncedIncidents?: number;
      message?: string;
    }>(baseUrl, '/firebase/sync', { method: 'POST' })
};
