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
    autoSyncToFirestore = true
  ): Promise<{ record: ScanRecord; firebase: SyncFeedback & { docPath?: string } }> {
    let record: ScanRecord;
    try {
      record = await apiClient.scanUpi(apiBaseUrl, input, uploadedMeta);
      localSaveScanRecord(record);
    } catch {
      record = localScanUpi(input, uploadedMeta);
    }

    if (!autoSyncToFirestore) {
      return {
        record,
        firebase: {
          syncedToFirebase: false,
          docPath: `upi_scans/${record.id}`,
          message: 'Saved locally (Auto-sync disabled in Settings)'
        }
      };
    }

    const syncRes = await syncScanToFirestore(record);
    return {
      record,
      firebase: {
        syncedToFirebase: syncRes.ok,
        docPath: syncRes.docPath,
        message: syncRes.ok
          ? `Stored in Firestore (${syncRes.docPath})`
          : syncRes.error || 'Saved locally (Firestore sync pending)'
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
    autoSyncToFirestore = true
  ): Promise<{ record: TransactionAssessment; firebase: SyncFeedback & { docPath?: string } }> {
    let record: TransactionAssessment;
    try {
      record = await apiClient.assessTransaction(apiBaseUrl, payload);
      localSaveTxRecord(record);
    } catch {
      record = localAssessTransaction(payload);
    }

    if (!autoSyncToFirestore) {
      return {
        record,
        firebase: {
          syncedToFirebase: false,
          docPath: `tx_assessments/${record.id}`,
          message: 'Saved locally (Auto-sync disabled in Settings)'
        }
      };
    }

    const syncRes = await syncAssessmentToFirestore(record);
    return {
      record,
      firebase: {
        syncedToFirebase: syncRes.ok,
        docPath: syncRes.docPath,
        message: syncRes.ok
          ? `Stored in Firestore (${syncRes.docPath})`
          : syncRes.error || 'Saved locally (Firestore sync pending)'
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
    payload: Record<string, unknown>
  ): Promise<{ record: IncidentRecord; firebase: SyncFeedback }> {
    let record: IncidentRecord;
    try {
      record = await apiClient.createIncident(apiBaseUrl, payload);
      localSaveIncidentRecord(record);
    } catch {
      record = localCreateIncident(payload);
    }
    const syncRes = await syncIncidentToFirestore(record);
    return {
      record,
      firebase: {
        syncedToFirebase: syncRes.ok,
        message: syncRes.ok ? 'Saved to backend & Firestore' : syncRes.error || 'Saved locally'
      }
    };
  },

  async updateIncidentStatus(
    apiBaseUrl: string,
    id: string,
    status: string
  ): Promise<SyncFeedback> {
    localUpdateIncidentStatus(id, status);
    await apiClient.updateIncidentStatus(apiBaseUrl, id, status).catch(() => null);
    const syncRes = await updateIncidentStatusInFirestore(id, status);
    return {
      syncedToFirebase: syncRes.ok,
      message: syncRes.ok ? 'Status updated in Firestore' : syncRes.error || 'Updated locally'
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
    const syncRes = await syncChecklistToFirestore(checklist);
    return {
      checklist,
      firebase: {
        syncedToFirebase: syncRes.ok,
        message: syncRes.ok ? 'Checklist synced to Firestore' : syncRes.error || 'Saved locally'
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
