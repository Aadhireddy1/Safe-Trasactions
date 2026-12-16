import {
  apiClient,
  AwarenessResponse,
  ChecklistItem,
  DashboardMetricsResponse,
  IncidentRecord,
  ScanRecord,
  TransactionAssessment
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
    const [backendMetrics, cloudScans, cloudAssessments, cloudIncidents] = await Promise.all([
      apiClient.getDashboardMetrics(apiBaseUrl),
      listScansFromFirestore(),
      listAssessmentsFromFirestore(),
      listIncidentsFromFirestore()
    ]);

    const firestoreHealthy = cloudScans.ok || cloudAssessments.ok || cloudIncidents.ok;
    const errorMsg = cloudScans.error || cloudAssessments.error || cloudIncidents.error;

    if (!firestoreHealthy) {
      return {
        metrics: backendMetrics,
        firebaseStatus: {
          syncedToFirebase: false,
          message: errorMsg || 'Firestore not reachable'
        }
      };
    }

    const extraScans = (cloudScans.data || []).length;
    const extraAssessments = (cloudAssessments.data || []).length;
    const extraIncidents = (cloudIncidents.data || []).length;

    return {
      metrics: {
        ...backendMetrics,
        summary: {
          ...backendMetrics.summary,
          totalScans: Math.max(backendMetrics.summary.totalScans, extraScans),
          totalAssessments: Math.max(backendMetrics.summary.totalAssessments, extraAssessments),
          totalIncidents: Math.max(backendMetrics.summary.totalIncidents, extraIncidents)
        }
      },
      firebaseStatus: {
        syncedToFirebase: true,
        message: 'Connected to Firestore (safe-trasactions)'
      }
    };
  },

  async scanUpi(
    apiBaseUrl: string,
    input: string,
    uploadedMeta?: import('./apiClient').UploadedScanMeta,
    autoSyncToFirestore = true
  ): Promise<{ record: ScanRecord; firebase: SyncFeedback & { docPath?: string } }> {
    const record = await apiClient.scanUpi(apiBaseUrl, input, uploadedMeta);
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
    const [localRes, cloudRes] = await Promise.all([
      apiClient.getScanHistory(apiBaseUrl).catch(() => ({ items: [] as ScanRecord[] })),
      listScansFromFirestore()
    ]);
    return mergeById(localRes.items, cloudRes.data || []);
  },

  async assessTransaction(
    apiBaseUrl: string,
    payload: Record<string, unknown>,
    autoSyncToFirestore = true
  ): Promise<{ record: TransactionAssessment; firebase: SyncFeedback & { docPath?: string } }> {
    const record = await apiClient.assessTransaction(apiBaseUrl, payload);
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
          : syncRes.error || 'Local only'
      }
    };
  },

  async loadTransactionHistory(apiBaseUrl: string): Promise<TransactionAssessment[]> {
    const [localRes, cloudRes] = await Promise.all([
      apiClient
        .getTransactionHistory(apiBaseUrl)
        .catch(() => ({ items: [] as TransactionAssessment[] })),
      listAssessmentsFromFirestore()
    ]);
    return mergeById(localRes.items, cloudRes.data || []);
  },

  async loadIncidents(apiBaseUrl: string): Promise<IncidentRecord[]> {
    const [localRes, cloudRes] = await Promise.all([
      apiClient.getIncidents(apiBaseUrl).catch(() => ({ items: [] as IncidentRecord[] })),
      listIncidentsFromFirestore()
    ]);
    return mergeById(localRes.items, cloudRes.data || []);
  },

  async createIncident(
    apiBaseUrl: string,
    payload: Record<string, unknown>
  ): Promise<{ record: IncidentRecord; firebase: SyncFeedback }> {
    const record = await apiClient.createIncident(apiBaseUrl, payload);
    const syncRes = await syncIncidentToFirestore(record);
    return {
      record,
      firebase: {
        syncedToFirebase: syncRes.ok,
        message: syncRes.ok ? 'Saved to backend & Firestore' : syncRes.error || 'Local only'
      }
    };
  },

  async updateIncidentStatus(
    apiBaseUrl: string,
    id: string,
    status: string
  ): Promise<SyncFeedback> {
    await apiClient.updateIncidentStatus(apiBaseUrl, id, status).catch(() => null);
    const syncRes = await updateIncidentStatusInFirestore(id, status);
    return {
      syncedToFirebase: syncRes.ok,
      message: syncRes.ok ? 'Status updated in Firestore' : syncRes.error || 'Updated locally'
    };
  },

  async loadAwareness(apiBaseUrl: string): Promise<AwarenessResponse> {
    const [backendData, cloudChecklist] = await Promise.all([
      apiClient.getAwareness(apiBaseUrl),
      fetchChecklistFromFirestore()
    ]);
    if (cloudChecklist.ok && cloudChecklist.data && cloudChecklist.data.length > 0) {
      return {
        ...backendData,
        checklist: cloudChecklist.data
      };
    }
    return backendData;
  },

  async toggleChecklist(
    apiBaseUrl: string,
    id: string,
    completed: boolean
  ): Promise<{ checklist: ChecklistItem[]; firebase: SyncFeedback }> {
    const res = await apiClient.toggleChecklist(apiBaseUrl, id, completed);
    const syncRes = await syncChecklistToFirestore(res.checklist);
    return {
      checklist: res.checklist,
      firebase: {
        syncedToFirebase: syncRes.ok,
        message: syncRes.ok ? 'Checklist synced to Firestore' : syncRes.error || 'Local only'
      }
    };
  }
};
