import {
  apiClient,
  AwarenessResponse,
  ChecklistItem,
  DashboardMetricsResponse,
  IncidentRecord,
  ScanRecord,
  TransactionAssessment,
  UploadedScanMeta
} from './apiClient';
import {
  fetchChecklistFromFirestore,
  listAssessmentsFromFirestore,
  listIncidentsFromFirestore,
  listScansFromFirestore,
  syncAssessmentToFirestore,
  syncChecklistToFirestore,
  syncIncidentToFirestore,
  syncScanToFirestore,
  updateIncidentStatusInFirestore
} from './firebaseService';
import {
  localAssessTransaction,
  localBuildDashboardMetrics,
  localCreateIncident,
  localEvaluateQuiz,
  localGetAwareness,
  localListIncidents,
  localListScans,
  localListTransactions,
  localSaveIncidentRecord,
  localSaveScanRecord,
  localSaveTxRecord,
  localScanUpi,
  localToggleChecklist,
  localUpdateIncidentStatus
} from './localUpiEngine';

export interface SyncFeedback {
  syncedToFirebase: boolean;
  docPath?: string;
  message: string;
}

function mergeById<T extends { id: string; createdAt?: string }>(primary: T[], secondary: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of secondary) map.set(item.id, item);
  for (const item of primary) map.set(item.id, item);
  return Array.from(map.values()).sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tb - ta;
  });
}

export const dataSyncService = {
  getLocalDashboardSnapshot(): DashboardMetricsResponse {
    return localBuildDashboardMetrics();
  },

  getLocalAwarenessSnapshot(): AwarenessResponse {
    return localGetAwareness();
  },

  getLocalScanHistorySnapshot(): ScanRecord[] {
    return localListScans();
  },

  getLocalTransactionHistorySnapshot(): TransactionAssessment[] {
    return localListTransactions();
  },

  getLocalIncidentsSnapshot(): IncidentRecord[] {
    return localListIncidents();
  },

  async loadDashboard(apiBaseUrl: string): Promise<{
    metrics: DashboardMetricsResponse;
    firebaseStatus: SyncFeedback;
  }> {
    const [backendRes, cloudScans, cloudAssessments, cloudIncidents] = await Promise.all([
      apiClient.getDashboardMetrics(apiBaseUrl).catch(() => null),
      listScansFromFirestore(),
      listAssessmentsFromFirestore(),
      listIncidentsFromFirestore()
    ]);

    const mergedScans = mergeById(localListScans(), cloudScans.data || []);
    const mergedTx = mergeById(localListTransactions(), cloudAssessments.data || []);
    const mergedIncidents = mergeById(localListIncidents(), cloudIncidents.data || []);
    const fallbackMetrics = localBuildDashboardMetrics(mergedScans, mergedTx, mergedIncidents);

    const firestoreHealthy = cloudScans.ok || cloudAssessments.ok || cloudIncidents.ok;
    const errorMsg = cloudScans.error || cloudAssessments.error || cloudIncidents.error;

    const baseMetrics = backendRes || fallbackMetrics;

    return {
      metrics: {
        ...baseMetrics,
        summary: {
          ...baseMetrics.summary,
          totalScans: Math.max(baseMetrics.summary.totalScans, mergedScans.length),
          totalAssessments: Math.max(baseMetrics.summary.totalAssessments, mergedTx.length),
          totalIncidents: Math.max(baseMetrics.summary.totalIncidents, mergedIncidents.length)
        }
      },
      firebaseStatus: firestoreHealthy
        ? { syncedToFirebase: true, message: 'Connected to Firestore (safe-trasactions)' }
        : { syncedToFirebase: false, message: errorMsg || 'Local evaluation store active' }
    };
  },

  async scanUpi(
    apiBaseUrl: string,
    input: string,
    uploadedMeta?: UploadedScanMeta,
    autoSyncToFirestore = true,
    onCloudSync?: (feedback: SyncFeedback) => void
  ): Promise<{ record: ScanRecord; firebase: SyncFeedback }> {
    let record: ScanRecord;
    try {
      record = await apiClient.scanUpi(apiBaseUrl, input, uploadedMeta);
      localSaveScanRecord(record);
    } catch {
      record = localScanUpi(input, uploadedMeta);
    }

    const docPath = `upi_scans/${record.id}`;
    if (!autoSyncToFirestore) {
      return {
        record,
        firebase: {
          syncedToFirebase: false,
          docPath,
          message: 'Saved locally (Auto-sync disabled in Settings)'
        }
      };
    }

    // Fire Firestore sync in background so UI displays the scan verdict immediately without spinning.
    void syncScanToFirestore(record).then((syncRes) => {
      onCloudSync?.({
        syncedToFirebase: syncRes.ok,
        docPath: syncRes.docPath || docPath,
        message: syncRes.ok
          ? `Stored in Firestore (${syncRes.docPath || docPath})`
          : syncRes.error || 'Saved locally (Firestore sync pending)'
      });
    });

    return {
      record,
      firebase: {
        syncedToFirebase: false,
        docPath,
        message: 'Saved locally — syncing to Firestore in background...'
      }
    };
  },

  async loadScanHistory(apiBaseUrl: string): Promise<ScanRecord[]> {
    const [localApiRes, cloudRes] = await Promise.all([
      apiClient.getScanHistory(apiBaseUrl).catch(() => ({ items: [] as ScanRecord[] })),
      listScansFromFirestore()
    ]);
    return mergeById(mergeById(localApiRes.items, localListScans()), cloudRes.data || []);
  },

  async assessTransaction(
    apiBaseUrl: string,
    payload: Record<string, unknown>,
    autoSyncToFirestore = true,
    onCloudSync?: (feedback: SyncFeedback) => void
  ): Promise<{ record: TransactionAssessment; firebase: SyncFeedback }> {
    let record: TransactionAssessment;
    try {
      record = await apiClient.assessTransaction(apiBaseUrl, payload);
      localSaveTxRecord(record);
    } catch {
      record = localAssessTransaction(payload);
    }

    const docPath = `tx_assessments/${record.id}`;
    if (!autoSyncToFirestore) {
      return {
        record,
        firebase: {
          syncedToFirebase: false,
          docPath,
          message: 'Saved locally (Auto-sync disabled in Settings)'
        }
      };
    }

    void syncAssessmentToFirestore(record).then((syncRes) => {
      onCloudSync?.({
        syncedToFirebase: syncRes.ok,
        docPath: syncRes.docPath || docPath,
        message: syncRes.ok
          ? `Stored in Firestore (${syncRes.docPath || docPath})`
          : syncRes.error || 'Saved locally (Firestore sync pending)'
      });
    });

    return {
      record,
      firebase: {
        syncedToFirebase: false,
        docPath,
        message: 'Saved locally — syncing to Firestore in background...'
      }
    };
  },

  async loadTransactionHistory(apiBaseUrl: string): Promise<TransactionAssessment[]> {
    const [localApiRes, cloudRes] = await Promise.all([
      apiClient
        .getTransactionHistory(apiBaseUrl)
        .catch(() => ({ items: [] as TransactionAssessment[] })),
      listAssessmentsFromFirestore()
    ]);
    return mergeById(mergeById(localApiRes.items, localListTransactions()), cloudRes.data || []);
  },

  async loadIncidents(apiBaseUrl: string): Promise<IncidentRecord[]> {
    const [localApiRes, cloudRes] = await Promise.all([
      apiClient.getIncidents(apiBaseUrl).catch(() => ({ items: [] as IncidentRecord[] })),
      listIncidentsFromFirestore()
    ]);
    return mergeById(mergeById(localApiRes.items, localListIncidents()), cloudRes.data || []);
  },

  async createIncident(
    apiBaseUrl: string,
    payload: Record<string, unknown>,
    onCloudSync?: (feedback: SyncFeedback) => void
  ): Promise<{ record: IncidentRecord; firebase: SyncFeedback }> {
    let record: IncidentRecord;
    try {
      record = await apiClient.createIncident(apiBaseUrl, payload);
      localSaveIncidentRecord(record);
    } catch {
      record = localCreateIncident(payload);
    }
    const docPath = `incidents/${record.id}`;
    void syncIncidentToFirestore(record).then((syncRes) => {
      onCloudSync?.({
        syncedToFirebase: syncRes.ok,
        docPath: syncRes.docPath || docPath,
        message: syncRes.ok ? 'Saved to backend & Firestore' : syncRes.error || 'Saved locally'
      });
    });
    return {
      record,
      firebase: {
        syncedToFirebase: false,
        docPath,
        message: 'Saved locally — syncing to Firestore...'
      }
    };
  },

  async updateIncidentStatus(
    apiBaseUrl: string,
    id: string,
    status: string
  ): Promise<SyncFeedback> {
    localUpdateIncidentStatus(id, status);
    void apiClient.updateIncidentStatus(apiBaseUrl, id, status).catch(() => null);
    void updateIncidentStatusInFirestore(id, status);
    return {
      syncedToFirebase: false,
      message: 'Status updated locally — syncing...'
    };
  },

  async loadAwareness(apiBaseUrl: string): Promise<AwarenessResponse> {
    const [backendData, cloudChecklist] = await Promise.all([
      apiClient.getAwareness(apiBaseUrl).catch(() => null),
      fetchChecklistFromFirestore()
    ]);
    const baseData = backendData || localGetAwareness();
    if (cloudChecklist.ok && cloudChecklist.data && cloudChecklist.data.length > 0) {
      return {
        ...baseData,
        checklist: cloudChecklist.data
      };
    }
    return baseData;
  },

  async toggleChecklist(
    apiBaseUrl: string,
    id: string,
    completed: boolean
  ): Promise<{ checklist: ChecklistItem[]; firebase: SyncFeedback }> {
    let checklist: ChecklistItem[];
    try {
      const res = await apiClient.toggleChecklist(apiBaseUrl, id, completed);
      checklist = res.checklist;
      localToggleChecklist(id, completed);
    } catch {
      checklist = localToggleChecklist(id, completed);
    }
    void syncChecklistToFirestore(checklist);
    return {
      checklist,
      firebase: {
        syncedToFirebase: true,
        message: 'Checklist saved'
      }
    };
  },

  async submitQuiz(apiBaseUrl: string, answers: Record<string, number>) {
    try {
      return await apiClient.submitQuiz(apiBaseUrl, answers);
    } catch {
      return localEvaluateQuiz(answers);
    }
  }
};
